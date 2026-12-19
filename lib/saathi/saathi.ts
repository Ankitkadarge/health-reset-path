// Saathi's brain: one incoming client message in, one reply out, with check-ins and alerts logged.
// Order matters: consent commands, then the red-flag check, then AI coaching.
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { findRedFlag, urgentReply } from "./redflags.js";
import { detectLanguage, type Lang } from "./language.js";
import { SaathiTurn, saathiSystem } from "./prompt.js";
import { store, type Checkin } from "../store.js";

export const SAATHI_MODEL = process.env.OPENAI_MODEL || "gpt-6.2-sol";

export type ApprovedPlan = { client_id: string; status: string; profile: { name: string; language?: string }; plan: unknown };
export type Incoming = { text?: string; image?: { mime: string; base64: string } };
export type Outcome = { reply: string; kind: "stop" | "delete" | "urgent" | "urgent_followup" | "coaching" | "paused"; turn?: SaathiTurn };

const say = { // fixed replies, so they never depend on the AI
  stop: { hi: "ठीक है, अब Saathi आपको संदेश नहीं भेजेगी। आपकी सहमति वापस ले ली गई है। दोबारा शुरू करने के लिए START लिखें।", kn: "ಸರಿ, ಇನ್ನು ಸಾಥಿ ನಿಮಗೆ ಸಂದೇಶ ಕಳುಹಿಸುವುದಿಲ್ಲ. ನಿಮ್ಮ ಒಪ್ಪಿಗೆಯನ್ನು ಹಿಂಪಡೆಯಲಾಗಿದೆ. ಮತ್ತೆ ಶುರು ಮಾಡಲು START ಎಂದು ಬರೆಯಿರಿ.", hinglish: "Theek hai, ab Saathi aapko message nahi bhejegi. Aapki consent withdraw ho gayi hai. Dobara shuru karne ke liye START likhein.", en: "Okay, Saathi will stop messaging you and your consent has been withdrawn. Reply START to begin again." },
  delete: { hi: "आपका डेटा मिटाने का अनुरोध दर्ज हो गया है। हमारी टीम इसे पूरा करके आपको बताएगी।", kn: "ನಿಮ್ಮ ಮಾಹಿತಿಯನ್ನು ಅಳಿಸುವ ವಿನಂತಿ ದಾಖಲಾಗಿದೆ. ನಮ್ಮ ತಂಡ ಅದನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ ನಿಮಗೆ ತಿಳಿಸುತ್ತದೆ.", hinglish: "Aapka data delete karne ki request note ho gayi hai. Humari team ise poora karke aapko batayegi.", en: "Your request to delete your data is recorded. Our team will complete it and confirm with you." },
  paused: { hi: "आपने संदेश बंद किए हुए हैं। दोबारा शुरू करने के लिए START लिखें।", kn: "ನೀವು ಸಂದೇಶಗಳನ್ನು ನಿಲ್ಲಿಸಿದ್ದೀರಿ. ಮತ್ತೆ ಶುರು ಮಾಡಲು START ಎಂದು ಬರೆಯಿರಿ.", hinglish: "Aapne messages band kiye hue hain. Dobara shuru karne ke liye START likhein.", en: "You have stopped messages. Reply START to begin again." },
  restart: { hi: "स्वागत है! Saathi फिर से आपके साथ है।", kn: "ಮತ್ತೆ ಸ್ವಾಗತ! ಸಾಥಿ ಮತ್ತೆ ನಿಮ್ಮ ಜೊತೆಗಿದ್ದಾಳೆ.", hinglish: "Welcome back! Saathi phir se aapke saath hai.", en: "Welcome back! Saathi is with you again." },
  followup: { hi: "हमारी टीम को सूचना दी जा चुकी है और वह जल्द संपर्क करेगी। तबियत ठीक न लगे तो तुरंत डॉक्टर से मिलें या 112 पर कॉल करें।", kn: "ನಮ್ಮ ತಂಡಕ್ಕೆ ತಿಳಿಸಲಾಗಿದೆ, ಅವರು ಶೀಘ್ರದಲ್ಲೇ ನಿಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸುತ್ತಾರೆ. ಹುಷಾರಿಲ್ಲ ಎನಿಸಿದರೆ ತಕ್ಷಣ ವೈದ್ಯರನ್ನು ಭೇಟಿ ಮಾಡಿ ಅಥವಾ 112 ಗೆ ಕರೆ ಮಾಡಿ.", hinglish: "Humari team ko bata diya gaya hai, woh jaldi contact karegi. Tabiyat theek na lage toh turant doctor se milein ya 112 call karein.", en: "Our team has been alerted and will contact you soon. If you feel unwell, see a doctor now or call 112." },
};

const TYPE: Record<SaathiTurn["intent"], Checkin["type"]> = { meal_photo: "meal_photo", meal_text: "free_text", sleep: "sleep", movement: "movement", medication: "medication", mood: "mood", plan_question: "free_text", medical_question: "free_text", off_topic: "free_text", greeting: "free_text", other: "free_text" };

export async function handleMessage(p: ApprovedPlan, msg: Incoming, client = new OpenAI()): Promise<Outcome> {
  const id = p.client_id, text = (msg.text ?? "").trim(), conv = store.conversation(id);
  const lang: Lang = detectLanguage(text, p.profile.language === "hi" || p.profile.language === "kn" ? p.profile.language : "en");
  store.addMessage({ client_id: id, from: "client", text: text || "[photo]" });
  store.updateConversation(id, { last_client_message_at: new Date().toISOString() });
  const done = (o: Outcome) => { store.addMessage({ client_id: id, from: "saathi", text: o.reply }); return o; };

  // 1. Consent commands (DPDP): withdraw, delete, restart.
  const cmd = text.toUpperCase();
  if (cmd === "STOP") { store.updateConversation(id, { consent: "withdrawn" }); store.addAlert({ client_id: id, severity: "review", reason: "Client withdrew consent (STOP)", message_excerpt: text }); return done({ kind: "stop", reply: say.stop[lang] }); }
  if (cmd === "DELETE") { store.updateConversation(id, { consent: "withdrawn", deletion_requested_at: new Date().toISOString() }); store.addAlert({ client_id: id, severity: "review", reason: "Client asked for their data to be deleted (DELETE)", message_excerpt: text }); return done({ kind: "delete", reply: say.delete[lang] }); }
  if (cmd === "START" && conv.consent === "withdrawn") { store.updateConversation(id, { consent: "given" }); return done({ kind: "coaching", reply: say.restart[lang] }); }

  // 2. Red flags run before anything else, even for a client who has paused messages.
  const flag = text ? findRedFlag(text) : null;
  if (flag) {
    store.addAlert({ client_id: id, severity: "urgent", reason: flag.reason, message_excerpt: flag.excerpt });
    store.updateConversation(id, { urgent_open: true });
    return done({ kind: "urgent", reply: urgentReply(lang) });
  }
  if (conv.consent === "withdrawn") return done({ kind: "paused", reply: say.paused[lang] });
  // While an urgent alert is open, normal coaching stops until a coordinator closes it.
  if (conv.urgent_open) return done({ kind: "urgent_followup", reply: say.followup[lang] });

  // 3. AI coaching against the approved plan.
  const history = store.recentMessages(id, 11).slice(0, -1).map((m) => ({ role: m.from === "client" ? ("user" as const) : ("assistant" as const), content: m.text }));
  const nowIST = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", hour: "2-digit", minute: "2-digit" });
  const content: OpenAI.Responses.ResponseInputMessageContentList = [{ type: "input_text", text: text || "(photo, no caption)" }];
  if (msg.image) content.push({ type: "input_image", detail: "auto", image_url: `data:${msg.image.mime};base64,${msg.image.base64}` });

  const response = await client.responses.parse({
    model: SAATHI_MODEL,
    reasoning: { effort: "low" },
    instructions: saathiSystem(p.profile.name.replace(/\s*\(TEST\)/, ""), p.plan, lang, nowIST),
    input: [...history, { role: "user", content }],
    text: { format: zodTextFormat(SaathiTurn, "saathi_turn") },
    store: false,
  });
  const turn = SaathiTurn.parse(response.output_parsed ?? JSON.parse(response.output_text));

  // The AI may spot an emergency the word list missed: escalate the same way.
  if (turn.red_flag) {
    store.addAlert({ client_id: id, severity: "urgent", reason: turn.red_flag_reason || "AI-detected red flag", message_excerpt: text.slice(0, 200) });
    store.updateConversation(id, { urgent_open: true });
    return done({ kind: "urgent", reply: urgentReply(lang), turn });
  }
  if (turn.flag_for_review) store.addAlert({ client_id: id, severity: "review", reason: turn.review_reason || turn.intent, message_excerpt: text.slice(0, 200) });
  if (!["off_topic", "greeting", "other"].includes(turn.intent))
    store.addCheckin({ client_id: id, type: msg.image ? "meal_photo" : TYPE[turn.intent], raw_message: text, photo_url: msg.image ? "(photo received)" : null, ai_assessment: { on_plan: turn.on_plan, notes: turn.assessment_notes } });
  return done({ kind: "coaching", reply: turn.reply, turn });
}
