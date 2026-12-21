// Today's list: only steps from the approved plan, in the order of the day, with fixed keys.
import { test } from "node:test";
import assert from "node:assert/strict";
import { boardSummary, dayItems, itemLabel, listForAI, listLines, progress, validKeys, walkMinutes } from "../lib/saathi/checklist.js";
import { samplePlan } from "./fixtures.js";

const twoDaysAgo = () => new Date(Date.now() - 2 * 86_400_000).toISOString();

test("today's list follows the day: sleep, medicines, meals in time order with the walk before dinner, then habits", () => {
  const items = dayItems(samplePlan(), { programmeDay: 9, approvedAt: twoDaysAgo() });
  assert.deepEqual(items.map((i) => i.key), ["sleep", "meds", "meal:breakfast", "meal:lunch", "walk", "meal:dinner", "habit:0", "habit:1", "habit:2"]);
  const breakfast = items.find((i) => i.key === "meal:breakfast");
  assert.equal(breakfast?.time, "08:00");
  assert.equal(breakfast?.text, "Besan chilla 3"); // approved 2 days ago: today is day 3 of the meal plan
  assert.equal(items.find((i) => i.key === "walk")?.minutes, 20);
  assert.equal(items.find((i) => i.key === "habit:0")?.text, "Tea without sugar");
});

test("no plan, no list; no medicines in the plan, no medicines step", () => {
  assert.deepEqual(dayItems(null), []);
  assert.deepEqual(dayItems("nonsense"), []);
  const items = dayItems(samplePlan({ medication_reminders: [] }), { programmeDay: 1 });
  assert.equal(items.some((i) => i.kind === "meds"), false);
});

test("habits about medicines are left out: the medicines step already covers them, exactly as prescribed", () => {
  const plan = samplePlan({ daily_habits: [
    { habit: "Take metformin after lunch", when: "Lunch", how: "With food" },
    { habit: "Medicines on time", when: "Morning", how: "Alarm" },
    { habit: "Water", when: "All day", how: "8 glasses" },
    { habit: "Tea without sugar", when: "Morning", how: "Half a spoon less" },
    { habit: "Sleep by 11 pm", when: "Night", how: "Phone away" },
    { habit: "Stretch", when: "Evening", how: "5 minutes" },
  ] });
  const habits = dayItems(plan, { programmeDay: 1 }).filter((i) => i.kind === "habit");
  assert.deepEqual(habits.map((h) => h.key), ["habit:2", "habit:3", "habit:4"]); // at most 3, keyed by their place in the plan
  assert.deepEqual(habits.map((h) => h.text), ["Water", "Tea without sugar", "Sleep by 11 pm"]);
});

test("the walk grows with the plan's gentle build-up, week by week", () => {
  const plan = samplePlan({ activity_plan: { weeks: [
    { week: "Week 1-2", daily_minutes: 10, what: "Walk after lunch", how: "Slowly" },
    { week: "Week 3-4", daily_minutes: 20, what: "Walk after meals", how: "Two walks" },
    { week: "Week 5+", daily_minutes: 30, what: "Brisk walk", how: "Evening" },
  ], safety_notes: [] } });
  assert.equal(walkMinutes(plan, 1), 10);
  assert.equal(walkMinutes(plan, 14), 10);
  assert.equal(walkMinutes(plan, 15), 20);
  assert.equal(walkMinutes(plan, 40), 30);
  assert.equal(walkMinutes(plan, null), 10);
  assert.equal(walkMinutes(samplePlan(), 200), 20); // past the last stage: keep the latest one reached
});

test("progress: done, partly, missed and what is left", () => {
  const items = dayItems(samplePlan(), { programmeDay: 9 });
  const p = progress(items, [{ item: "sleep", status: "done" }, { item: "walk", status: "partly" }, { item: "meds", status: "missed" }, { item: "habit:9", status: "done" }]);
  assert.equal(p.total, 9);
  assert.equal(p.done, 1);
  assert.equal(p.partly, 1);
  assert.equal(p.missed, 1);
  assert.equal(p.left, 7); // 6 open + the walk started; a missed medicine is not "left"
  assert.equal(p.items.find((i) => i.key === "meal:lunch")?.status, "open");
});

test("only real keys of today's list are accepted, each once", () => {
  const items = dayItems(samplePlan(), { programmeDay: 9 });
  assert.deepEqual(validKeys(["walk", "meal:lunch", "meal:lunch", "habit:7", "bogus", 3, "meal:snack"], items), ["walk", "meal:lunch"]);
  assert.deepEqual(validKeys("walk", items), []);
});

test("steps read well in each language, with meal times", () => {
  const items = dayItems(samplePlan(), { programmeDay: 9 });
  assert.deepEqual(listLines(items, "en").slice(0, 5), ["• Tell Saathi how you slept", "• Medicines, as your doctor prescribed", "• Breakfast · 08:00", "• Lunch · 13:30", "• Walk 20 minutes"]);
  const lunch = items.find((i) => i.key === "meal:lunch")!;
  assert.equal(itemLabel(lunch, "hi"), "दोपहर का खाना");
  assert.equal(itemLabel(lunch, "kn"), "ಮಧ್ಯಾಹ್ನದ ಊಟ");
  assert.equal(itemLabel(items.find((i) => i.key === "walk")!, "hi"), "20 मिनट टहलना");
  assert.equal(itemLabel(lunch, "fr"), "Lunch");
});

test("the care team's board: how many are done, and short names for what is started, missed and still open", () => {
  const items = dayItems(samplePlan(), { programmeDay: 9 });
  const s = boardSummary(items, [{ item: "sleep", status: "done" }, { item: "meal:breakfast", status: "done" }, { item: "walk", status: "partly" }, { item: "meds", status: "missed" }]);
  assert.equal(s.done, 2);
  assert.equal(s.total, 9);
  assert.deepEqual(s.started, ["Walk 20 min"]);
  assert.deepEqual(s.missed, ["Medicines"]);
  assert.deepEqual(s.open, ["Lunch", "Dinner", "Tea without sugar", "Water", "Sleep"]);
  const none = boardSummary(items, null);
  assert.equal(none.done, 0);
  assert.equal(none.open.length, 9);
  assert.equal(none.open[0], "Sleep check-in");
});

test("Saathi sees each step with its key and status", () => {
  const items = dayItems(samplePlan(), { programmeDay: 9 });
  const lines = listForAI(items, [{ item: "meal:lunch", status: "done" }]);
  assert.ok(lines.includes("[meal:lunch] lunch at 13:30 (Moong dal): done"));
  assert.ok(lines.includes("[walk] walk 20 minutes (Walk after meals): open"));
  assert.ok(lines.includes("[meds] medicines taken exactly as their doctor prescribed: open"));
});
