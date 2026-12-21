// Ask Saathi the answer map's example questions with the real AI, as the synthetic Rajendra, and show what it did.
// Each question is one AI call, so this costs a little and is not part of npm test. Needs OPENAI_API_KEY in .env.local.
// Run: npm run try:answers              the first example of each card
//      npm run try:answers -- --all     every example
//      npm run try:answers -- A4 C2     only these cards
import { readFileSync } from "node:fs";
import { respond, type Context } from "../lib/saathi/saathi.js";
import { CARDS, cardById, routeFor } from "../lib/saathi/answers.js";

const sample = JSON.parse(readFileSync("samples/rajendra.test-2026-12-19T13-15-00.json", "utf8"));
const args = process.argv.slice(2);
const only = args.filter((a) => /^[a-i]\d+$/i.test(a)).map((a) => a.toUpperCase());
const ctx: Context = {
  name: sample.profile.name, language: sample.profile.language, plan: sample.plan, consent: "given", urgent_open: false, history: [],
  profile: sample.profile, programme: { months: 6, day: 9, plan_version: 1, plan_approved_at: new Date(Date.now() - 8 * 86_400_000).toISOString() },
};

let asked = 0, expected = 0;
for (const card of CARDS.filter((c) => !only.length || only.includes(c.id))) {
  const want = [card.route, ...(card.also ? [card.also.route] : [])];
  for (const text of args.includes("--all") ? card.asked : card.asked.slice(0, 1)) {
    if (text.startsWith("(")) continue; // a photo, not a text message
    const out = await respond(ctx, { text });
    const route = out.kind === "urgent" ? "urgent" : out.turn ? routeFor(out.turn.route, cardById(out.turn.card)) : out.kind;
    const fits = want.includes(route as (typeof want)[number]);
    asked++; if (fits) expected++;
    console.log(`${fits ? "  " : "✗ "}${card.id} ${text}`);
    console.log(`    route ${route}${fits ? "" : ` (map: ${want.join(" or ")})`}, card ${out.turn ? out.turn.card || "none" : "(word check, no AI)"}, alert ${out.effects.alert ? `${out.effects.alert.severity}: ${out.effects.alert.reason}` : "none"}`);
    console.log(`    Saathi: ${out.reply.replace(/\n/g, "\n            ")}\n`);
  }
}
console.log(`${expected} of ${asked} took the route the map gives. Read the replies too: the route is only half of it.`);
