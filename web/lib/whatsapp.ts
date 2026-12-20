// Sending WhatsApp messages from the website's server code, through Twilio or Meta.
// Twilio is used when TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN are set (the sandbox while Meta is not ready);
// otherwise Meta's Cloud API when WHATSAPP_TOKEN is set. With neither, nothing is sent ("dry run").
// Keys come from the environment (Vercel settings), never from code.
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

const GRAPH = `https://graph.facebook.com/${process.env.WHATSAPP_GRAPH_VERSION || "v23.0"}`;
const token = () => process.env.WHATSAPP_TOKEN;
const phoneId = () => process.env.WHATSAPP_PHONE_NUMBER_ID;
const twilioSid = () => process.env.TWILIO_ACCOUNT_SID;
const twilioToken = () => process.env.TWILIO_AUTH_TOKEN;
export const provider = (): "twilio" | "meta" | "none" =>
  twilioSid() && twilioToken() ? "twilio" : token() && phoneId() ? "meta" : "none";
export const dryRun = () => provider() === "none";

/** True only if Twilio signed this request (HMAC-SHA1 of the address + sorted form fields). */
export function signedByTwilio(urls: string[], params: Record<string, string>, header: string | null): boolean {
  const secret = twilioToken();
  if (!secret || !header) return false;
  const tail = Object.keys(params).sort().map((k) => k + params[k]).join("");
  const given = Buffer.from(header);
  return urls.some((u) => {
    const expected = Buffer.from(createHmac("sha1", secret).update(u + tail).digest("base64"));
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}

async function twilioSend(to: string, text: string): Promise<Sent> {
  const from = process.env.TWILIO_WHATSAPP_FROM || "whatsapp:+14155238886"; // Twilio's shared sandbox number
  const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${twilioSid()}/Messages.json`, {
    method: "POST",
    headers: { Authorization: "Basic " + Buffer.from(`${twilioSid()}:${twilioToken()}`).toString("base64"), "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ From: from, To: `whatsapp:+${to.replace(/\D/g, "")}`, Body: text.slice(0, 1600) }),
  });
  const j = (await r.json().catch(() => ({}))) as { sid?: string; message?: string; code?: number };
  if (!r.ok) return { ok: false, error: `Twilio ${j.code ?? r.status}: ${j.message ?? "error"}` };
  return { ok: true, id: j.sid ?? null };
}

/** Download a photo a client sent through Twilio. */
export async function downloadTwilioMedia(url: string): Promise<{ mime: string; base64: string } | null> {
  if (!/^https:\/\/api\.twilio\.com\//.test(url)) return null; // only Twilio's own media addresses
  const r = await fetch(url, { headers: { Authorization: "Basic " + Buffer.from(`${twilioSid()}:${twilioToken()}`).toString("base64") } });
  const mime = r.headers.get("content-type") ?? "";
  if (!r.ok || !mime.startsWith("image/")) return null;
  const buf = Buffer.from(await r.arrayBuffer());
  return buf.length > 8 * 1024 * 1024 ? null : { mime, base64: buf.toString("base64") };
}

// The welcome text (same words as the plan_ready_welcome template). Twilio's sandbox cannot use our
// own templates, so it sends this as a normal message: it arrives only within 24 hours of the client's last message.
export const WELCOME: Record<string, (name: string) => string> = {
  hi: (n) => `नमस्ते ${n} जी, मैं Health Reset Path से साथी हूँ। आपके डॉक्टर ने आपकी योजना मंज़ूर कर दी है। शुरू करने के लिए "हाँ" लिखें। संदेश बंद करने के लिए STOP लिखें।`,
  en: (n) => `Hello ${n}, I am Saathi, your companion from Health Reset Path. Your clinician has approved your plan. Reply "yes" to begin. Reply STOP at any time to stop messages.`,
  kn: (n) => `ನಮಸ್ಕಾರ ${n} ಅವರೇ, ನಾನು Health Reset Path ನಿಂದ ಸಾಥಿ, ನಿಮ್ಮ ಜೊತೆಗಾರ್ತಿ. ನಿಮ್ಮ ವೈದ್ಯರು ನಿಮ್ಮ ಯೋಜನೆಯನ್ನು ಅನುಮೋದಿಸಿದ್ದಾರೆ. ಶುರು ಮಾಡಲು "ಹೌದು" ಎಂದು ಬರೆಯಿರಿ. ಸಂದೇಶಗಳನ್ನು ನಿಲ್ಲಿಸಲು ಯಾವಾಗ ಬೇಕಾದರೂ STOP ಎಂದು ಬರೆಯಿರಿ.`,
};

/** True only if Meta signed this request body with our app secret. */
export function signedByMeta(raw: string, header: string | null): boolean {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret || !header) return false;
  const expected = Buffer.from("sha256=" + createHmac("sha256", secret).update(raw).digest("hex"));
  const given = Buffer.from(header);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

type Sent = { ok: true; id: string | null } | { ok: false; error: string };

async function post(body: object): Promise<Sent> {
  if (dryRun()) {
    console.log("[WhatsApp dry run, nothing sent]", JSON.stringify(body).slice(0, 300));
    return { ok: true, id: null };
  }
  const r = await fetch(`${GRAPH}/${phoneId()}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", ...body }),
  });
  const j = (await r.json().catch(() => ({}))) as { messages?: { id: string }[]; error?: { message?: string } };
  if (!r.ok) return { ok: false, error: j.error?.message ?? `WhatsApp error ${r.status}` };
  return { ok: true, id: j.messages?.[0]?.id ?? null };
}

/** A normal reply. Only allowed within 24 hours of the client's last message. */
export const sendText = (to: string, text: string) =>
  provider() === "twilio" ? twilioSend(to, text) : post({ to, type: "text", text: { body: text.slice(0, 4096) } });

/** An approved template (needed outside the 24-hour window). params fill {{1}}, {{2}}… */
export const sendTemplate = (to: string, name: string, language: string, params: string[]) =>
  provider() === "twilio" && name === "plan_ready_welcome"
    ? twilioSend(to, (WELCOME[language] ?? WELCOME.en)(params[0] ?? ""))
    : post({
    to,
    type: "template",
    template: { name, language: { code: language }, components: params.length ? [{ type: "body", parameters: params.map((p) => ({ type: "text", text: p })) }] : [] },
  });

/** Download a photo the client sent. */
export async function downloadMedia(id: string): Promise<{ mime: string; base64: string } | null> {
  if (provider() !== "meta") return null;
  const meta = (await (await fetch(`${GRAPH}/${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${token()}` } })).json()) as { url?: string; mime_type?: string };
  if (!meta.url || !meta.mime_type?.startsWith("image/")) return null;
  const file = await fetch(meta.url, { headers: { Authorization: `Bearer ${token()}` } });
  if (!file.ok) return null;
  const buf = Buffer.from(await file.arrayBuffer());
  if (buf.length > 8 * 1024 * 1024) return null;
  return { mime: meta.mime_type, base64: buf.toString("base64") };
}
