// Talking to Meta's WhatsApp Cloud API from the website's server code.
// Keys come from the environment (Vercel settings), never from code.
// With no WHATSAPP_TOKEN set, nothing is sent: messages are only written to the server log ("dry run").
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

const GRAPH = `https://graph.facebook.com/${process.env.WHATSAPP_GRAPH_VERSION || "v23.0"}`;
const token = () => process.env.WHATSAPP_TOKEN;
const phoneId = () => process.env.WHATSAPP_PHONE_NUMBER_ID;
export const dryRun = () => !token() || !phoneId();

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
export const sendText = (to: string, text: string) => post({ to, type: "text", text: { body: text.slice(0, 4096) } });

/** An approved template (needed outside the 24-hour window). params fill {{1}}, {{2}}… */
export const sendTemplate = (to: string, name: string, language: string, params: string[]) =>
  post({
    to,
    type: "template",
    template: { name, language: { code: language }, components: params.length ? [{ type: "body", parameters: params.map((p) => ({ type: "text", text: p })) }] : [] },
  });

/** Download a photo the client sent. */
export async function downloadMedia(id: string): Promise<{ mime: string; base64: string } | null> {
  if (dryRun()) return null;
  const meta = (await (await fetch(`${GRAPH}/${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${token()}` } })).json()) as { url?: string; mime_type?: string };
  if (!meta.url || !meta.mime_type?.startsWith("image/")) return null;
  const file = await fetch(meta.url, { headers: { Authorization: `Bearer ${token()}` } });
  if (!file.ok) return null;
  const buf = Buffer.from(await file.arrayBuffer());
  if (buf.length > 8 * 1024 * 1024) return null;
  return { mime: meta.mime_type, base64: buf.toString("base64") };
}
