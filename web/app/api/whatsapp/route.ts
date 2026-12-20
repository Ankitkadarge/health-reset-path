// Saathi's WhatsApp webhook: Meta calls this address for every message a client sends.
// Register in the Meta app: https://health-reset-path.vercel.app/api/whatsapp
// Saathi only answers numbers that signed up on the website, and only coaches against an APPROVED plan.
import { after } from "next/server";
import { handleInbound } from "@/lib/saathi-inbox";
import { signedByMeta, downloadMedia } from "@/lib/whatsapp";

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
    for (const m of messages) await handleInbound(toInbound(m)).catch((e) => console.error("Saathi could not handle a message:", e instanceof Error ? e.message : e));
  });
  return new Response("ok");
}

function toInbound(m: WaMessage) {
  return {
    id: m.id,
    from: m.from,
    type: m.type,
    text: m.text?.body ?? m.button?.text ?? m.interactive?.button_reply?.title ?? m.image?.caption ?? "",
    getImage: m.image ? () => downloadMedia(m.image!.id) : undefined,
  };
}
