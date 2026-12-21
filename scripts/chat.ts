// Talk to Saathi in the terminal as the synthetic Rajendra, without WhatsApp.
// Run: npm run chat
// Type a message and press Enter. To send a meal photo: /photo C:\path\to\meal.jpg optional caption
// Type /alerts to see alerts, /checkins to see the log, /quit to leave.
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { handleMessage, type ApprovedPlan } from "../lib/saathi/local.js";
import { store } from "../lib/store.js";

const plan: ApprovedPlan = JSON.parse(readFileSync(process.argv[2] ?? "data/approved/rajendra-test.json", "utf8"));
const rl = createInterface({ input: process.stdin, output: process.stdout });
console.log(`Chatting with Saathi as ${plan.profile.name}. /photo <path> [caption], /alerts, /checkins, /quit\n`);

const piped = !process.stdin.isTTY;
process.stdout.write("You: ");
for await (const raw of rl) {
  const line = raw.trim();
  if (piped) console.log(line);
  if (!line) { process.stdout.write("You: "); continue; }
  if (line === "/quit") break;
  if (line === "/alerts") { process.stdout.write("\n"); console.table(store.alerts(plan.client_id).map((a) => ({ severity: a.severity, reason: a.reason, excerpt: a.message_excerpt.slice(0, 50) }))); continue; }
  if (line === "/checkins") { console.table(store.checkins(plan.client_id).map((c) => ({ type: c.type, on_plan: c.ai_assessment.on_plan, notes: c.ai_assessment.notes.slice(0, 70) }))); continue; }
  try {
    let msg: Parameters<typeof handleMessage>[1] = { text: line };
    const photo = line.match(/^\/photo\s+("([^"]+)"|(\S+))\s*(.*)$/);
    if (photo) {
      const file = photo[2] ?? photo[3];
      msg = { text: photo[4], image: { mime: /\.png$/i.test(file) ? "image/png" : "image/jpeg", base64: readFileSync(file).toString("base64") } };
    }
    const out = await handleMessage(plan, msg);
    console.log(`Saathi: ${out.reply}${out.kind !== "coaching" ? `   [${out.kind}]` : out.turn ? `   [${out.turn.intent}, ${out.turn.route}${out.turn.card ? ` card ${out.turn.card}` : ""}, on plan: ${out.turn.on_plan}]` : ""}\n`);
  } catch (e) { console.error("Error:", e instanceof Error ? e.message : e, "\n"); }
  process.stdout.write("You: ");
}
rl.close();
