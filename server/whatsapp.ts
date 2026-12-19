// WhatsApp connection (Meta WhatsApp Cloud API). Receives client messages, asks Saathi, sends the reply.
// Run: npm run whatsapp   (then expose port 3000 with a tunnel and register https://<tunnel>/webhook in the Meta app)
// Only phone numbers listed in data/clients.json get replies: Saathi never talks to strangers.
import { createServer, type IncomingMessage } from "node:http";
import { createHmac, timingSafeEqual } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
import { handleMessage, type ApprovedPlan, type Incoming } from "../lib/saathi/saathi.js";

const env = (k: string) => { const v = process.env[k]; if (!v) throw new Error(`Missing ${k} in .env.local (see .env.example)`); return v; };
const TOKEN = env("WHATSAPP_TOKEN"), PHONE_ID = env("WHATSAPP_PHONE_NUMBER_ID"), VERIFY = env("WHATSAPP_VERIFY_TOKEN"), SECRET = env("WHATSAPP_APP_SECRET");
const GRAPH = `https://graph.facebook.com/${process.env.WHATSAPP_GRAPH_VERSION || "v23.0"}`;
const PORT = Number(process.env.PORT || 3000);

// data/clients.json: { "919812345678": "data/approved/rajendra-test.json" }  (phone without +, with country code)
const clients = (): Record<string, string> => (existsSync("data/clients.json") ? JSON.parse(readFileSync("data/clients.json", "utf8")) : {});
const seen = new Set<string>(); // Meta can deliver the same message twice

async function send(to: string, body: string) {
  const r = await fetch(`${GRAPH}/${PHONE_ID}/messages`, {
    method: "POST", headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body } }),
  });
  if (!r.ok) console.error("Send failed", r.status, await r.text());
}

async function downloadMedia(id: string): Promise<{ mime: string; base64: string }> {
  const meta = await (await fetch(`${GRAPH}/${id}`, { headers: { Authorization: `Bearer ${TOKEN}` } })).json() as { url: string; mime_type: string };
  const file = await fetch(meta.url, { headers: { Authorization: `Bearer ${TOKEN}` } });
  return { mime: meta.mime_type, base64: Buffer.from(await file.arrayBuffer()).toString("base64") };
}

type WaMessage = { id: string; from: string; type: string; text?: { body: string }; image?: { id: string; caption?: string } };

async function onMessage(m: WaMessage) {
  if (seen.has(m.id)) return; seen.add(m.id);
  const planFile = clients()[m.from];
  if (!planFile) { console.log(`Ignored a message from an unregistered number ending ${m.from.slice(-4)}`); return; }
  const plan: ApprovedPlan = JSON.parse(readFileSync(planFile, "utf8"));
  if (plan.status !== "approved") { console.log(`No approved plan yet for ${plan.client_id}; not replying.`); return; }

  let incoming: Incoming;
  if (m.type === "text" && m.text) incoming = { text: m.text.body };
  else if (m.type === "image" && m.image) incoming = { text: m.image.caption ?? "", image: await downloadMedia(m.image.id) };
  else { await send(m.from, "Saathi can read text messages and photos for now. 🙏"); return; }

  const out = await handleMessage(plan, incoming);
  await send(m.from, out.reply);
  console.log(`${plan.client_id}: ${out.kind}${out.turn ? ` (${out.turn.intent})` : ""}`);
}

const rawBody = (req: IncomingMessage) => new Promise<Buffer>((ok) => { const parts: Buffer[] = []; req.on("data", (c) => parts.push(c)); req.on("end", () => ok(Buffer.concat(parts))); });

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://${req.headers.host}`);
  if (url.pathname !== "/webhook") { res.writeHead(404).end(); return; }

  if (req.method === "GET") { // Meta checks the webhook once when you register it
    const ok = url.searchParams.get("hub.mode") === "subscribe" && url.searchParams.get("hub.verify_token") === VERIFY;
    res.writeHead(ok ? 200 : 403).end(ok ? url.searchParams.get("hub.challenge") ?? "" : "");
    return;
  }
  if (req.method !== "POST") { res.writeHead(405).end(); return; }

  const body = await rawBody(req);
  const expected = Buffer.from("sha256=" + createHmac("sha256", SECRET).update(body).digest("hex"));
  const given = Buffer.from(String(req.headers["x-hub-signature-256"] ?? ""));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) { res.writeHead(401).end(); return; } // not from Meta
  res.writeHead(200).end(); // answer Meta at once, then work

  try {
    const data = JSON.parse(body.toString("utf8"));
    for (const entry of data.entry ?? []) for (const change of entry.changes ?? []) for (const m of change.value?.messages ?? [])
      onMessage(m).catch((e) => console.error("Could not handle a message:", e instanceof Error ? e.message : e));
  } catch (e) { console.error("Bad webhook body", e); }
}).listen(PORT, () => console.log(`Saathi's WhatsApp webhook is listening on http://localhost:${PORT}/webhook`));
