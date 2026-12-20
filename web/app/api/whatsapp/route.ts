// Saathi's WhatsApp webhook: Meta calls this address for every message a client sends.
// Register in the Meta app: https://reset-your-health.vercel.app/api/whatsapp
// Saathi only answers numbers that signed up on the website, and only coaches against an APPROVED plan.
import { after } from "next/server";
import { respond, type Incoming } from "@/lib/saathi/saathi";
import { supabasePublic } from "@/lib/supabase-server";
import { signedByMeta, sendText, downloadMedia } from "@/lib/whatsapp";

export const maxDuration = 300;

// Meta checks the address once when you register it.
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const ok = !!process.env.WHATSAPP_VERIFY_TOKEN && q.get("hub.mode") === "subscribe" && q.get("hub.verify_token") === process.env.WHATSAPP_VERIFY_TOKEN;
  return new Response(ok ? (q.get("hub.challenge") ?? "") : "", { status: ok ? 200 : 403 });
}

type WaMessage = {
  id: string; from: string; type: string;
  text?: { body: string };
  image?: { id: string; caption?: string };
  button?: { text: string };
  interactive?: { button_reply?: { title: string } };
};

export async function POST(req: Request) {
  const raw = await req.text();
  if (!signedByMeta(raw, req.headers.get("x-hub-signature-256"))) return new Response("", { status: 401 }); // not from Meta
  let messages: WaMessage[] = [];
  try {
    const data = JSON.parse(raw);
    for (const entry of data.entry ?? []) for (const change of entry.changes ?? []) messages.push(...(change.value?.messages ?? []));
  } catch {
    return new Response("", { status: 400 });
  }
  messages = messages.slice(0, 20);
  // Answer Meta at once, then do the slow part (AI) after the response.
  after(async () => {
    for (const m of messages) await handle(m).catch((e) => console.error("Saathi could not handle a message:", e instanceof Error ? e.message : e));
  });
  return new Response("ok");
}

type Ctx = { signup_id: string; name: string; language: string; status: string; urgent_open: boolean; plan: unknown | null; recent: { direction: "in" | "out"; body: string }[] };

const UNSUPPORTED: Record<string, string> = {
  hi: "साथी अभी सिर्फ़ लिखे हुए संदेश और फ़ोटो पढ़ सकती है। 🙏",
  kn: "ಸಾಥಿ ಸದ್ಯಕ್ಕೆ ಬರೆದ ಸಂದೇಶಗಳು ಮತ್ತು ಫೋಟೋಗಳನ್ನು ಮಾತ್ರ ಓದಬಲ್ಲಳು. 🙏",
  en: "Saathi can read text messages and photos for now. 🙏",
};
const TROUBLE: Record<string, string> = {
  hi: "माफ़ कीजिए, अभी जवाब नहीं दे पा रही हूँ। हमारी टीम आपका संदेश देखेगी। आपात स्थिति में 112 पर कॉल करें।",
  kn: "ಕ್ಷಮಿಸಿ, ಈಗ ಉತ್ತರಿಸಲು ಆಗುತ್ತಿಲ್ಲ. ನಮ್ಮ ತಂಡ ನಿಮ್ಮ ಸಂದೇಶ ನೋಡುತ್ತದೆ. ತುರ್ತು ಸಂದರ್ಭದಲ್ಲಿ 112 ಗೆ ಕರೆ ಮಾಡಿ.",
  en: "Sorry, I can't reply right now. Our team will see your message. In an emergency, call 112.",
};

async function handle(m: WaMessage) {
  const key = process.env.SAATHI_BOT_KEY;
  if (!key) throw new Error("SAATHI_BOT_KEY is not set");
  const db = supabasePublic();

  const { data: fresh, error: claimErr } = await db.rpc("saathi_claim", { p_key: key, p_wa_message_id: m.id });
  if (claimErr) throw new Error(claimErr.message);
  if (!fresh) return; // Meta sent this one before

  const { data, error } = await db.rpc("saathi_context", { p_key: key, p_phone: m.from });
  if (error) throw new Error(error.message);
  const ctx = data as Ctx | null;
  if (!ctx) { console.log(`Ignored a message from a number that has not signed up (ends ${m.from.slice(-4)})`); return; }
  const lang = ["hi", "kn", "en"].includes(ctx.language) ? ctx.language : "en";

  const text = m.text?.body ?? m.button?.text ?? m.interactive?.button_reply?.title ?? m.image?.caption ?? "";
  let incoming: Incoming | null = null;
  if (m.type === "image" && m.image) {
    const image = await downloadMedia(m.image.id);
    incoming = image ? { text, image } : { text };
  } else if (text) incoming = { text };

  const record = (p: object) => db.rpc("saathi_record", { p_key: key, p_signup_id: ctx.signup_id, p }).then(({ error: e }) => { if (e) console.error("Could not save:", e.message); });
  const inMsg = { direction: "in", body: (text || `[${m.type}]`).slice(0, 4096), kind: m.type, wa_message_id: m.id };

  if (!incoming) {
    await record({ messages: [inMsg, { direction: "out", body: UNSUPPORTED[lang], kind: "unsupported" }], client_spoke: true });
    await sendText(m.from, UNSUPPORTED[lang]);
    return;
  }

  let out;
  try {
    out = await respond(
      {
        name: ctx.name, language: ctx.language, plan: ctx.plan,
        consent: ctx.status === "opted_out" ? "withdrawn" : "given",
        urgent_open: ctx.urgent_open,
        history: ctx.recent.map((r) => ({ from: r.direction === "in" ? "client" : "saathi", text: r.body })),
      },
      incoming,
    );
  } catch (e) {
    // The AI failed. Red flags were already checked before the AI, so this is a normal message: tell a human.
    console.error("Saathi AI failed:", e instanceof Error ? e.message : e);
    await record({ messages: [inMsg, { direction: "out", body: TROUBLE[lang], kind: "error" }], client_spoke: true,
      alert: { severity: "review", reason: "Saathi could not reply (AI error). Please answer this client.", message_excerpt: text.slice(0, 200) } });
    await sendText(m.from, TROUBLE[lang]);
    return;
  }

  const e = out.effects;
  // Save first (so an urgent alert is on the staff page even if sending fails), then reply.
  await record({
    messages: [inMsg, { direction: "out", body: out.reply, kind: out.kind }],
    client_spoke: true,
    ...(e.alert && { alert: e.alert }),
    ...(e.checkin && { checkin: e.checkin }),
    ...(e.urgent && { urgent: true }),
    ...(e.delete && { delete: true }),
    ...(ctx.status === "plan_approved" && { status: "active" }), // first reply after the welcome
    ...(e.consent === "withdrawn" && { status: "opted_out" }),
    ...(e.consent === "given" && { status: ctx.plan ? "active" : "in_intake" }),
  });
  const sent = await sendText(m.from, out.reply);
  if (!sent.ok) console.error("WhatsApp send failed:", sent.error);
  console.log(`Saathi: ${out.kind}${out.turn ? ` (${out.turn.intent})` : ""}`);
}
