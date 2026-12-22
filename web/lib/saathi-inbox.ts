// Saathi's inbox: one client message in (from the web app chat, or WhatsApp if it is connected), reply out, everything saved.
// Saathi only answers clients who signed up, and only coaches against an APPROVED plan.
import "server-only";
import { respond, type Context, type Incoming } from "@/lib/saathi/saathi";
import type { CheckinLite } from "@/lib/planner/adherence";
import type { Tick } from "@/lib/saathi/checklist";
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

/** What the database tells Saathi about a client (saathi_context / saathi_context_for). */
export type Ctx = {
  signup_id: string; name: string; language: string; status: string; urgent_open: boolean; plan: unknown | null;
  recent: { direction: "in" | "out"; body: string }[];
  last_client_message_at?: string | null;
  programme_months?: number | null; programme_day?: number | null;
  plan_version?: number | null; plan_approved_at?: string | null; plan_demo?: boolean;
  plan_changes?: { summary?: string; list?: string[]; for_client?: { language?: string; text?: string } } | null;
  profile?: Record<string, unknown> | null;
  checkins?: CheckinLite[];
  review?: { status: string; trigger: string; created_at: string } | null;
  opener_today?: boolean;
  ticks_today?: Tick[];      // today's list: what is ticked off so far today
};

/** The database's view of a client, in the shape Saathi's brain takes. */
export function toSaathiContext(ctx: Ctx): Context {
  return {
    name: ctx.name, language: ctx.language, plan: ctx.plan,
    consent: ctx.status === "opted_out" ? "withdrawn" : "given",
    urgent_open: ctx.urgent_open,
    history: (ctx.recent ?? []).map((r) => ({ from: r.direction === "in" ? "client" : "saathi", text: r.body })),
    programme: { months: ctx.programme_months ?? null, day: ctx.programme_day ?? null, plan_version: ctx.plan_version ?? null, plan_approved_at: ctx.plan_approved_at ?? null, plan_demo: ctx.plan_demo === true },
    profile: ctx.profile ?? null,
    checkins: ctx.checkins ?? [],
    plan_changes: ctx.plan_changes?.list?.length ? ctx.plan_changes.list : null,
    review: ctx.review ?? null,
    ticks: ctx.ticks_today ?? [],
  };
}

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
  if (out.request_review) {
    const { runReview } = await import("@/lib/agents");
    await runReview(ctx.signup_id, "client", out.request_review.note).catch((e) => console.error("Review failed:", e));
  }
}

/** One turn with Saathi, from any channel (WhatsApp or the web chat): decide the reply, save everything, return the reply.
 *  Everything is saved BEFORE the reply goes out, so an urgent alert is on the staff page even if sending fails. */
export async function saathiTurn(
  ctx: Ctx,
  m: { text: string; image?: Incoming["image"] | null; kind: string; wa_message_id?: string },
): Promise<{ reply: string; kind: string; request_review?: { note: string } }> {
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
    out = await respond(toSaathiContext(ctx), incoming);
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
    ...(e.ticks?.length && { ticks: e.ticks.map((t) => ({ ...t, source: "chat" })) }), // steps of today's list the client said they did
    ...(e.urgent && { urgent: true }),
    ...(e.delete && { delete: true }),
    ...(ctx.status === "plan_approved" && { status: "active" }), // first reply after the welcome
    ...(e.consent === "withdrawn" && { status: "opted_out" }),
    ...(e.consent === "given" && { status: ctx.plan ? "active" : "in_intake" }),
  });
  console.log(`Saathi: ${out.kind}${out.turn ? ` (${out.turn.intent}, ${out.turn.route}${out.turn.card ? ` card ${out.turn.card}` : ""}${e.checkin?.barrier ? `, reason: ${e.checkin.barrier}` : ""})` : ""}`);
  return { reply: out.reply, kind: out.kind, ...(e.request_review && { request_review: e.request_review }) };
}
