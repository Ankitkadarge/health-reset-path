// The report at the end of the day: counts and steps worked out by the app, kind words by the AI (checked), fixed words as a fallback.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fallbackWords, reportText, reportWords, type ReportInput } from "../lib/saathi/report.js";
import { dayItems } from "../lib/saathi/checklist.js";
import { hasBannedWording } from "../lib/planner/checks.js";
import { samplePlan } from "./fixtures.js";

const items = dayItems(samplePlan(), { programmeDay: 9 });
const day = (o: Partial<ReportInput> = {}): ReportInput => ({
  name: "Rajendra (TEST)", language: "en", day: 9, items,
  ticks: [{ item: "sleep", status: "done" }, { item: "meal:breakfast", status: "done" }, { item: "meal:lunch", status: "done" }, { item: "walk", status: "partly" }, { item: "meds", status: "missed" }],
  ...o,
});
function fakeAI(answer: object, seen: { args?: Record<string, unknown> } = {}) {
  return { responses: { parse: async (args: Record<string, unknown>) => { seen.args = args; return { output_parsed: answer, output_text: "" }; } } } as never;
}
const words = (o: Record<string, unknown> = {}) => ({
  praise: [{ key: "meal:lunch", line: "Dal and sabzi, just as planned." }, { key: "meal:dinner", line: "Not done, must be dropped." }],
  went_well: "You kept your meals on time all day.", tomorrow: "Tomorrow, a 10-minute walk after lunch.", self_care: "Sit with your family for a while tonight.", ...o,
});

test("the fixed report: count, a kind word for each step done, what is still open, and three short lines", () => {
  const r = day();
  const t = reportText(r, fallbackWords(r));
  assert.match(t, /^\*Your day, day 9\*\n3 of 9 steps done today\./);
  assert.match(t, /✓ Tell Saathi how you slept: thank you for telling me/);
  assert.match(t, /✓ Breakfast: nicely done, just as planned/);
  assert.match(t, /🌱 Walk 20 minutes: a good start/);
  assert.match(t, /Still open: Medicines, as your doctor prescribed, Dinner, Tea without sugar, Water, Sleep/);
  assert.match(t, /💪 You kept going all day\./);
  assert.match(t, /🎯 Tomorrow, try to tick off: Walk 20 minutes\./);
  assert.match(t, /🌙 Rest well tonight/);
  assert.equal(hasBannedWording(t), false);
});

test("the fixed report in Hindi and Kannada", () => {
  const hi = reportText(day({ language: "hi" }), fallbackWords(day({ language: "hi" })));
  assert.match(hi, /^\*आपका दिन, दिन 9\*\nआज 9 में से 3 कदम पूरे हुए।/);
  assert.match(hi, /अभी बाकी:/);
  const kn = reportText(day({ language: "kn" }), fallbackWords(day({ language: "kn" })));
  assert.match(kn, /^\*ನಿಮ್ಮ ದಿನ, 9ನೇ ದಿನ\*\nಇಂದು 9 ಹೆಜ್ಜೆಗಳಲ್ಲಿ 3 ಪೂರ್ಣವಾಗಿವೆ\./);
});

test("every step done: no open list, and tomorrow keeps the rhythm", () => {
  const r = day({ ticks: items.map((i) => ({ item: i.key, status: "done" as const })) });
  const t = reportText(r, fallbackWords(r));
  assert.match(t, /9 of 9 steps done today\./);
  assert.doesNotMatch(t, /Still open/);
  assert.match(t, /🎯 Tomorrow, keep the same rhythm\./);
});

test("the AI writes the kind words; praise for a step not done is dropped, and the AI never sees the full name", async () => {
  const seen: { args?: Record<string, unknown> } = {};
  const w = await reportWords(day(), fakeAI(words(), seen));
  assert.deepEqual(w.praise.map((p) => p.key), ["meal:lunch"]);
  const sys = String(seen.args?.instructions);
  assert.match(sys, /\[walk\] walk 20 minutes \(Walk after meals\): partly/);
  assert.match(sys, /Never food, sweets or drinks as a reward/);
  assert.doesNotMatch(sys, /TEST/);
  assert.equal(seen.args?.store, false);
  const t = reportText(day(), w);
  assert.match(t, /✓ Lunch: Dal and sabzi, just as planned\./);
  assert.match(t, /✓ Breakfast: nicely done, just as planned/); // no AI word for it: the fixed one
  assert.match(t, /💪 You kept your meals on time all day\.\n🎯 Tomorrow, a 10-minute walk after lunch\.\n🌙 Sit with your family/);
});

test("words that break the rules are refused, so the fixed words are used", async () => {
  await assert.rejects(reportWords(day(), fakeAI(words({ went_well: "This will cure your diabetes!" }))));
  await assert.rejects(reportWords(day(), fakeAI(words({ self_care: "" }))));
  await assert.rejects(reportWords(day(), fakeAI(words({ tomorrow: "x".repeat(200) }))));
});

test("the fixed words never offer food as a reward", () => {
  for (const language of ["en", "hi", "kn"]) {
    const w = fallbackWords(day({ language }));
    assert.doesNotMatch(`${w.went_well} ${w.self_care}`, /sweet|dessert|treat yourself|मिठाई|ಸಿಹಿ/i);
  }
});
