// Saathi's WhatsApp address for Twilio (used while Meta is not ready).
// In Twilio: Messaging → Try it out → WhatsApp sandbox settings → "When a message comes in":
//   https://health-reset-path.vercel.app/api/twilio   (POST)
import { after } from "next/server";
import { handleInbound } from "@/lib/saathi-inbox";
import { signedByTwilio, downloadTwilioMedia } from "@/lib/whatsapp";

export const maxDuration = 300;

const EMPTY = '<?xml version="1.0" encoding="UTF-8"?><Response></Response>'; // "no reply here": Saathi replies separately

export async function POST(req: Request) {
  const raw = await req.text();
  const params = Object.fromEntries(new URLSearchParams(raw));
  // Twilio signs the exact public address it called. Behind Vercel, check the forwarded host too.
  const u = new URL(req.url);
  const host = req.headers.get("x-forwarded-host");
  const urls = [req.url, ...(host ? [`https://${host}${u.pathname}${u.search}`] : [])];
  if (!signedByTwilio(urls, params, req.headers.get("x-twilio-signature"))) return new Response("", { status: 401 }); // not from Twilio

  const from = (params.From ?? "").replace(/^whatsapp:/, "").replace(/\D/g, "");
  const id = params.MessageSid ?? params.SmsMessageSid;
  if (!from || !id) return xml();
  const media = Number(params.NumMedia ?? 0) > 0 ? params.MediaUrl0 : undefined;
  const isImage = !!media && (params.MediaContentType0 ?? "").startsWith("image/");

  after(() =>
    handleInbound({
      id,
      from,
      type: isImage ? "image" : media ? "media" : "text",
      text: params.Body ?? "",
      getImage: isImage ? () => downloadTwilioMedia(media!) : undefined,
    }).catch((e) => console.error("Saathi could not handle a message:", e instanceof Error ? e.message : e)),
  );
  return xml();
}

const xml = () => new Response(EMPTY, { headers: { "Content-Type": "text/xml" } });
