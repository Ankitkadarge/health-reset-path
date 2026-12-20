// Saathi's inbox: one incoming WhatsApp message (from Meta or Twilio) in, reply out, everything saved.
// Saathi only answers numbers that signed up on the website, and only coaches against an APPROVED plan.
import "server-only";
import { respond, type Incoming } from "@/lib/saathi/saathi";
import { supabasePublic } from "@/lib/supabase-server";
import { sendText } from "@/lib/whatsapp";

/** A message in a provider-neutral shape. from = digits with country code, no + */
export type InboundMessage = {
  id: string;
  from: string;
  type: string; // text / image / audio / ...
  text: string;
  getImage?: () => Promise<{ mime: string; base64: string } | null>;
};

export type Ctx = { signup_id: string; name: string; language: string; status: string; urgent_open: boolean; plan: unknown | null; recent: { direction: "in" | "out"; body: string }[] };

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

export async function handleInbound(m: InboundMessage) {
  const key = process.env.SAATHI_BOT_KEY;
  if (!key) throw new Error("SAATHI_BOT_KEY is not set");
  const db = supabasePublic();

  const { data: fresh, error: claimErr } = await db.rpc("saathi_claim", { p_key: key, p_wa_message_id: m.id });
  if (claimErr) throw new Error(claimErr.message);
  if (!fresh) return; // sent to us before

  const { data, error } = await db.rpc("saathi_context", { p_key: key, p_phone: m.from });
  if (error) throw new Error(error.message);
  const ctx = data as Ctx | null;
  if (!ctx) { console.log(`Ignored a message from a number that has not signed up (ends ${m.from.slice(-4)})`); return; }

  let image: Incoming["image"] | null = null;
  if (m.type === "image" && m.getImage) image = await m.getImage();
  const out = await saathiTurn(ctx, { text: m.text, image, kind: m.type, wa_message_id: m.id });
  const sent = await sendText(m.from, out.reply);
  if (!sent.ok) console.error("WhatsApp send failed:", sent.error);
}

/** One turn with Saathi, from any channel (WhatsApp or the web chat): decide the reply, save everything, return the reply.
 *  Everything is saved BEFORE the reply goes out, so an urgent alert is on the staff page even if sending fails. */
export async function saathiTurn(
  ctx: Ctx,
  m: { text: string; image?: Incoming["image"] | null; kind: string; wa_message_id?: string },
): Promise<{ reply: string; kind: string }> {
  const key = process.env.SAATHI_BOT_KEY!;
  const db = supabasePublic();
  const lang = ["hi", "kn", "en"].includes(ctx.language) ? ctx.language : "en";
  const text = m.text.trim();
  const incoming: Incoming | null = m.image ? { text, image: m.image } : text ? { text } : null;
  const record = (p: object) => db.rpc("saathi_record", { p_key: key, p_signup_id: ctx.signup_id, p }).then(({ error: e }) => { if (e) console.error("Could not save:", e.message); });
  const inMsg = { direction: "in", body: (text || (m.image ? "[photo]" : `[${m.kind}]`)).slice(0, 4096), kind: m.kind, wa_message_id: m.wa_message_id ?? null };

  if (!incoming) {
    await record({ messages: [inMsg, { direction: "out", body: UNSUPPORTED[lang], kind: "unsupported" }], client_spoke: true });
    return { reply: UNSUPPORTED[lang], kind: "unsupported" };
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
    return { reply: TROUBLE[lang], kind: "error" };
  }

  const e = out.effects;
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
  console.log(`Saathi: ${out.kind}${out.turn ? ` (${out.turn.intent})` : ""}`);
  return { reply: out.reply, kind: out.kind };
}
