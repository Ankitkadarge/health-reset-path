// COPY of ../lib/saathi/saathi.ts. Do not edit here: edit the original and run npm run sync:planner.
// Saathi's brain: one incoming client message in, one reply out, plus what to record.
// It saves nothing itself: the caller stores the messages, check-in, alert and state changes
// (local files for the terminal chat, Supabase for the web app).
// Order matters: consent commands, then the red-flag check, then AI coaching.
// The AI answers from the plan and the answer map, and names the route it took; the code acts on the route,
// so a question that must reach the care team (tell) or an emergency (urgent) always does.
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { findRedFlag, urgentReply } from "./redflags";
import { detectLanguage, type Lang } from "./language";
import { SaathiTurn, saathiSystem, type SaathiBrief } from "./prompt";
import { checkinLines, planForSaathi, profileLines, recurringBarrier, todayFromPlan, weeklyTarget } from "./brief";
import type { CheckinLite } from "../planner/adherence";
import { dayItems, listForAI, progress, validKeys, type Tick } from "./checklist";
import { appWordsLine, cardById, routeFor, type Card } from "./answers";

export const SAATHI_MODEL = process.env.OPENAI_MODEL || "gpt-6.2-sol";

export type CheckinType = "meal_photo" | "sleep" | "movement" | "medication" | "mood" | "free_text";
export type Context = {
  name: string;
  language?: string | null;               // the language they signed up in
  plan: unknown | null;                   // the latest APPROVED plan, or null if none yet
  consent: "given" | "withdrawn";
  urgent_open: boolean;                   // an urgent alert is waiting for a human
  history: { from: "client" | "saathi"; text: string }[]; // last few messages, oldest first
  // The fuller picture the web app has. All optional, so the terminal chat keeps working without them.
  programme?: { months: number | null; day: number | null; plan_version?: number | null; plan_approved_at?: string | null } | null;
  profile?: Record<string, unknown> | null; // the intake, without name and phone
  checkins?: CheckinLite[] | null;          // last 7 days, oldest first
  plan_changes?: string[] | null;           // what changed in the latest approved plan version
  review?: { status: string; trigger?: string; created_at?: string } | null; // latest plan review, if any
  ticks?: Tick[] | null;                    // today's list: what is ticked so far today
};
export type Incoming = { text?: string; image?: { mime: string; base64: string } };
export type Effects = {
  alert?: { severity: "urgent" | "review"; reason: string; message_excerpt: string };
  checkin?: { type: CheckinType; raw_message: string; had_photo: boolean; on_plan: "yes" | "partly" | "no" | "n/a"; notes: string; barrier?: string; barrier_detail?: string };
  request_review?: { note: string };      // the client asked for (or agreed to) a plan adjustment: start a review
  consent?: "given" | "withdrawn";
  delete?: boolean;
  urgent?: boolean;
  ticks?: Tick[];                         // steps of today's list this message shows are done (or partly done)
};
export type Outcome = { reply: string; kind: "stop" | "delete" | "restart" | "urgent" | "urgent_followup" | "coaching" | "paused" | "waiting"; turn?: SaathiTurn; effects: Effects };

const say = { // fixed replies, so they never depend on the AI
  stop: { hi: "ठीक है, अब Saathi आपको संदेश नहीं भेजेगी। आपकी सहमति वापस ले ली गई है। दोबारा शुरू करने के लिए START लिखें।", kn: "ಸರಿ, ಇನ್ನು ಸಾಥಿ ನಿಮಗೆ ಸಂದೇಶ ಕಳುಹಿಸುವುದಿಲ್ಲ. ನಿಮ್ಮ ಒಪ್ಪಿಗೆಯನ್ನು ಹಿಂಪಡೆಯಲಾಗಿದೆ. ಮತ್ತೆ ಶುರು ಮಾಡಲು START ಎಂದು ಬರೆಯಿರಿ.", hinglish: "Theek hai, ab Saathi aapko message nahi bhejegi. Aapki consent withdraw ho gayi hai. Dobara shuru karne ke liye START likhein.", en: "Okay, Saathi will stop messaging you and your consent has been withdrawn. Reply START to begin again." },
  delete: { hi: "आपका डेटा मिटाने का अनुरोध दर्ज हो गया है। हमारी टीम इसे पूरा करके आपको बताएगी।", kn: "ನಿಮ್ಮ ಮಾಹಿತಿಯನ್ನು ಅಳಿಸುವ ವಿನಂತಿ ದಾಖಲಾಗಿದೆ. ನಮ್ಮ ತಂಡ ಅದನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ ನಿಮಗೆ ತಿಳಿಸುತ್ತದೆ.", hinglish: "Aapka data delete karne ki request note ho gayi hai. Humari team ise poora karke aapko batayegi.", en: "Your request to delete your data is recorded. Our team will complete it and confirm with you." },
  paused: { hi: "आपने संदेश बंद किए हुए हैं। दोबारा शुरू करने के लिए START लिखें।", kn: "ನೀವು ಸಂದೇಶಗಳನ್ನು ನಿಲ್ಲಿಸಿದ್ದೀರಿ. ಮತ್ತೆ ಶುರು ಮಾಡಲು START ಎಂದು ಬರೆಯಿರಿ.", hinglish: "Aapne messages band kiye hue hain. Dobara shuru karne ke liye START likhein.", en: "You have stopped messages. Reply START to begin again." },
  restart: { hi: "स्वागत है! Saathi फिर से आपके साथ है।", kn: "ಮತ್ತೆ ಸ್ವಾಗತ! ಸಾಥಿ ಮತ್ತೆ ನಿಮ್ಮ ಜೊತೆಗಿದ್ದಾಳೆ.", hinglish: "Welcome back! Saathi phir se aapke saath hai.", en: "Welcome back! Saathi is with you again." },
  waiting: { hi: "धन्यवाद! आपकी योजना अभी तैयार हो रही है। डॉक्टर के मंज़ूर करते ही साथी आपसे जुड़ेगी। आपात स्थिति में 112 पर कॉल करें।", kn: "ಧನ್ಯವಾದಗಳು! ನಿಮ್ಮ ಯೋಜನೆ ಇನ್ನೂ ತಯಾರಾಗುತ್ತಿದೆ. ವೈದ್ಯರು ಅನುಮೋದಿಸಿದ ತಕ್ಷಣ ಸಾಥಿ ನಿಮ್ಮ ಜೊತೆ ಸೇರುತ್ತಾಳೆ. ತುರ್ತು ಸಂದರ್ಭದಲ್ಲಿ 112 ಗೆ ಕರೆ ಮಾಡಿ.", hinglish: "Dhanyavaad! Aapka plan abhi taiyaar ho raha hai. Doctor ke approve karte hi Saathi aapse judegi. Emergency mein 112 call karein.", en: "Thank you! Your plan is still being prepared. Saathi will start as soon as your clinician approves it. In an emergency, call 112." },
  followup: { hi: "हमारी टीम को सूचना दी जा चुकी है और वह जल्द संपर्क करेगी। तबियत ठीक न लगे तो तुरंत डॉक्टर से मिलें या 112 पर कॉल करें।", kn: "ನಮ್ಮ ತಂಡಕ್ಕೆ ತಿಳಿಸಲಾಗಿದೆ, ಅವರು ಶೀಘ್ರದಲ್ಲೇ ನಿಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸುತ್ತಾರೆ. ಹುಷಾರಿಲ್ಲ ಎನಿಸಿದರೆ ತಕ್ಷಣ ವೈದ್ಯರನ್ನು ಭೇಟಿ ಮಾಡಿ ಅಥವಾ 112 ಗೆ ಕರೆ ಮಾಡಿ.", hinglish: "Humari team ko bata diya gaya hai, woh jaldi contact karegi. Tabiyat theek na lage toh turant doctor se milein ya 112 call karein.", en: "Our team has been alerted and will contact you soon. If you feel unwell, see a doctor now or call 112." },
};

const TYPE: Record<SaathiTurn["intent"], CheckinType> = { meal_photo: "meal_photo", meal_text: "free_text", sleep: "sleep", movement: "movement", medication: "medication", mood: "mood", plan_question: "free_text", medical_question: "free_text", off_topic: "free_text", greeting: "free_text", other: "free_text" };

export const firstName = (name: string) => name.replace(/\s*\(TEST\)/, "").trim().split(/\s+/)[0] || name;

/** Everything Saathi is told about this client today. */
export function briefFor(ctx: Context, lang: Lang, now: Date = new Date()): SaathiBrief {
  const review = ctx.review;
  const items = todaysItems(ctx, now);
  const p = progress(items, ctx.ticks);
  return {
    name: firstName(ctx.name),
    language: lang,
    now: now.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }),
    plan: planForSaathi(ctx.plan), // without the care team's notes, which hold the lab values
    programme: ctx.programme ? { months: ctx.programme.months, day: ctx.programme.day, plan_version: ctx.programme.plan_version ?? null } : null,
    profile: profileLines(ctx.profile),
    today: todayFromPlan(ctx.plan, ctx.programme?.plan_approved_at, now),
    weekly_target: weeklyTarget(ctx.plan),
    checkins: checkinLines(ctx.checkins),
    recurring_barrier: recurringBarrier(ctx.checkins),
    plan_changes: ctx.plan_changes ?? null,
    review_in_progress: !!review && (review.status === "drafting" || review.status === "drafted"),
    today_list: items.length ? listForAI(items, ctx.ticks) : null,
    list_counts: items.length ? { done: p.done, total: p.total } : null,
    app_words: appWordsLine(ctx.language),
  };
}

/** Today's list for this client, from the approved plan (empty without one). */
export function todaysItems(ctx: Pick<Context, "plan" | "programme">, now: Date = new Date()) {
  return ctx.plan ? dayItems(ctx.plan, { programmeDay: ctx.programme?.day ?? null, approvedAt: ctx.programme?.plan_approved_at ?? null, now }) : [];
}

/** An alert reason that names the answer-map card, so the care team can check the reply against the map. */
const withCard = (reason: string, card?: Card) => (card ? `${reason} (answer card ${card.id})` : reason);

/** `now` is only for tests that need the same day and time on every run (scripts/try-replies.ts). */
export async function respond(ctx: Context, msg: Incoming, client?: OpenAI, now: Date = new Date()): Promise<Outcome> {
  const text = (msg.text ?? "").trim();
  const lang: Lang = detectLanguage(text, ctx.language === "hi" || ctx.language === "kn" ? ctx.language : "en");

  // 1. Consent commands (DPDP): withdraw, delete, restart.
  const cmd = text.toUpperCase();
  // STOP / DELETE / START say nothing about language: answer in the language they signed up in.
  const cmdLang: Lang = ctx.language === "hi" || ctx.language === "kn" ? ctx.language : "en";
  if (cmd === "STOP") return { kind: "stop", reply: say.stop[cmdLang], effects: { consent: "withdrawn", alert: { severity: "review", reason: "Client withdrew consent (STOP)", message_excerpt: text } } };
  if (cmd === "DELETE") return { kind: "delete", reply: say.delete[cmdLang], effects: { consent: "withdrawn", delete: true, alert: { severity: "review", reason: "Client asked for their data to be deleted (DELETE)", message_excerpt: text } } };
  if (cmd === "START" && ctx.consent === "withdrawn") return { kind: "restart", reply: say.restart[cmdLang], effects: { consent: "given" } };

  // 2. Red flags run before anything else, even for a client who has paused messages or has no plan yet.
  const flag = text ? findRedFlag(text) : null;
  if (flag) return { kind: "urgent", reply: urgentReply(lang), effects: { urgent: true, alert: { severity: "urgent", reason: flag.reason, message_excerpt: flag.excerpt } } };
  if (ctx.consent === "withdrawn") return { kind: "paused", reply: say.paused[lang], effects: {} };
  // While an urgent alert is open, normal coaching stops until a coordinator closes it.
  if (ctx.urgent_open) return { kind: "urgent_followup", reply: say.followup[lang], effects: {} };
  // No approved plan yet: the AI never coaches without one.
  if (!ctx.plan) return { kind: "waiting", reply: say.waiting[lang], effects: {} };

  // 3. AI coaching against the approved plan.
  const history = ctx.history.slice(-10).map((m) => ({ role: m.from === "client" ? ("user" as const) : ("assistant" as const), content: m.text }));
  const content: OpenAI.Responses.ResponseInputMessageContentList = [{ type: "input_text", text: text || "(photo, no caption)" }];
  if (msg.image) content.push({ type: "input_image", detail: "auto", image_url: `data:${msg.image.mime};base64,${msg.image.base64}` });

  const response = await (client ?? new OpenAI()).responses.parse({
    model: SAATHI_MODEL,
    reasoning: { effort: "low" },
    instructions: saathiSystem(briefFor(ctx, lang, now)),
    input: [...history, { role: "user", content }],
    text: { format: zodTextFormat(SaathiTurn, "saathi_turn") },
    store: false,
  });
  const turn = SaathiTurn.parse(response.output_parsed ?? JSON.parse(response.output_text));
  // The route the app acts on: the stricter of the AI's route and the route of the answer-map card it followed.
  const card = cardById(turn.card);
  const route = routeFor(turn.route, card);

  // The AI may spot an emergency the word list missed: escalate the same way. An urgent card or route counts too.
  if (turn.red_flag || route === "urgent")
    return { kind: "urgent", reply: urgentReply(lang), turn, effects: { urgent: true, alert: { severity: "urgent", reason: withCard(turn.red_flag_reason.trim() || card?.topic || "AI-detected red flag", card), message_excerpt: text.slice(0, 200) } } };
  const effects: Effects = {};
  // The tell route always reaches the care team, even if the AI forgot to flag it.
  if (turn.flag_for_review || route === "tell")
    effects.alert = { severity: "review", reason: withCard(turn.review_reason.trim() || card?.topic || turn.intent, card), message_excerpt: text.slice(0, 200) };
  const barrier = turn.barrier !== "none" ? turn.barrier : undefined;
  // Log a check-in for anything about the plan, and for any message that tells us why something did not happen.
  // A declined message (off topic, someone else's health) logs nothing.
  if ((route !== "decline" && !["off_topic", "greeting", "other"].includes(turn.intent)) || barrier)
    effects.checkin = {
      type: msg.image ? "meal_photo" : TYPE[turn.intent], raw_message: text, had_photo: !!msg.image, on_plan: turn.on_plan, notes: turn.assessment_notes,
      ...(barrier ? { barrier, barrier_detail: turn.barrier_detail.trim().slice(0, 500) } : {}),
    };
  if (turn.plan_change_request) effects.request_review = { note: [text, turn.barrier_detail].filter(Boolean).join(" | ").slice(0, 1000) };
  const items = todaysItems(ctx, now);
  const done = validKeys(turn.done_items, items);
  const partly = validKeys(turn.partly_items, items).filter((k) => !done.includes(k));
  if (done.length || partly.length)
    effects.ticks = [...done.map((item) => ({ item, status: "done" as const })), ...partly.map((item) => ({ item, status: "partly" as const }))];
  return { kind: "coaching", reply: turn.reply, turn, effects };
}
