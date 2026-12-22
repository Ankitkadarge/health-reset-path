// Saathi's fixed decisions (no AI call): consent commands, red flags, pauses, no plan yet.
import { test } from "node:test";
import assert from "node:assert/strict";
import { respond, type Context } from "../lib/saathi/saathi.js";

const base: Context = { name: "Rajendra (TEST)", language: "hi", plan: { x: 1 }, consent: "given", urgent_open: false, history: [] };
const noAI = { responses: { parse: () => { throw new Error("AI must not be called"); } } } as never;

test("STOP withdraws consent and flags for review", async () => {
  const o = await respond(base, { text: "stop" }, noAI);
  assert.equal(o.kind, "stop"); assert.equal(o.effects.consent, "withdrawn"); assert.equal(o.effects.alert?.severity, "review");
});
test("DELETE records a deletion request", async () => {
  const o = await respond(base, { text: "DELETE" }, noAI);
  assert.equal(o.kind, "delete"); assert.equal(o.effects.delete, true);
});
test("START after STOP restarts", async () => {
  const o = await respond({ ...base, consent: "withdrawn" }, { text: "START" }, noAI);
  assert.equal(o.kind, "restart"); assert.equal(o.effects.consent, "given");
});
test("red flag escalates even with no plan and paused messages", async () => {
  const o = await respond({ ...base, plan: null, consent: "withdrawn" }, { text: "शुगर 52 आई है, हाथ कांप रहे हैं" }, noAI);
  assert.equal(o.kind, "urgent"); assert.equal(o.effects.urgent, true); assert.equal(o.effects.alert?.severity, "urgent");
  assert.match(o.reply, /112/);
});
test("paused client gets no coaching", async () => {
  assert.equal((await respond({ ...base, consent: "withdrawn" }, { text: "aaj 2 roti khayi" }, noAI)).kind, "paused");
});
test("open urgent alert pauses coaching", async () => {
  assert.equal((await respond({ ...base, urgent_open: true }, { text: "nashta kar liya" }, noAI)).kind, "urgent_followup");
});
test("no approved plan: fixed waiting reply, never AI", async () => {
  const o = await respond({ ...base, plan: null, language: "kn" }, { text: "ನಮಸ್ಕಾರ" }, noAI);
  assert.equal(o.kind, "waiting"); assert.match(o.reply, /ಯೋಜನೆ/);
});
test("STOP from a Hindi client is answered in Hindi", async () => {
  assert.match((await respond(base, { text: "STOP" }, noAI)).reply, /संदेश/);
});

// ---- Coaching with a fake AI: what Saathi is told, and what gets recorded. ----
import { samplePlan, sampleProfile } from "./fixtures.js";
import { dailyOpener, openerFallback } from "../lib/saathi/opener.js";
import { dayItems } from "../lib/saathi/checklist.js";
import { planForSaathi } from "../lib/saathi/brief.js";
import { PlanDraft } from "../lib/planner/schema.js";

const turn = (o: Record<string, unknown> = {}) => ({
  intent: "movement", reply: "कोई बात नहीं! दुकान पर भीड़ में चलना मुश्किल है।", on_plan: "no", assessment_notes: "No walk today",
  card: "", route: "answer", barrier: "none", barrier_detail: "", plan_change_request: false, flag_for_review: false, review_reason: "", red_flag: false, red_flag_reason: "", done_items: [], partly_items: [], ...o,
});
function fakeAI(answer: object, seen: { args?: Record<string, unknown> } = {}) {
  return { responses: { parse: async (args: Record<string, unknown>) => { seen.args = args; return { output_parsed: answer, output_text: "" }; } } } as never;
}
const full: Context = {
  ...base, plan: samplePlan(),
  programme: { months: 6, day: 9, plan_version: 2, plan_approved_at: new Date(Date.now() - 2 * 86_400_000).toISOString() },
  profile: sampleProfile,
  checkins: [
    { at: new Date(Date.now() - 86_400_000).toISOString(), type: "movement", on_plan: "no", notes: "No walk", barrier: "work", barrier_detail: "shop busy" },
    { at: new Date(Date.now() - 50_000_000).toISOString(), type: "movement", on_plan: "no", notes: "No walk", barrier: "work", barrier_detail: "customers" },
    { at: new Date(Date.now() - 20_000_000).toISOString(), type: "movement", on_plan: "no", notes: "No walk", barrier: "work", barrier_detail: "stock came" },
  ],
  plan_changes: ["Walk moved to 11:00 and 17:00"],
};

test("Saathi is told the client's picture, but no lab values", async () => {
  const seen: { args?: Record<string, unknown> } = {};
  await respond(full, { text: "aaj walk nahi ho paya" }, fakeAI(turn(), seen));
  const sys = String(seen.args?.instructions);
  assert.match(sys, /Their own goal: Walk my daughter to college/);
  assert.match(sys, /6-month programme, day 9, plan version 2/);
  assert.match(sys, /day 3 of the 7-day meal plan: Theme 3/); // approved 2 days ago: today is plan day 3
  assert.match(sys, /Besan chilla 3/);
  assert.match(sys, /This week's target: Tea without sugar 5 of 7 days/);
  assert.match(sys, /reason: work \(shop busy\)/);
  assert.match(sys, /came up 3 times this week/);
  assert.match(sys, /Walk moved to 11:00 and 17:00/);
  assert.match(sys, /Today's list: .*\. 0 of 9 done so far/);
  assert.match(sys, /\[meal:lunch\] lunch at 13:30 \(Moong dal\): open/);
  assert.match(sys, /Rajendra/);
  assert.doesNotMatch(sys, /TEST/);
  // Labs stay with the clinician: the part about the client has none, and the map's general answers carry none of their values.
  assert.doesNotMatch(sys.slice(sys.indexOf("About this client")), /8\.6|hba1c|7\.2/i);
  assert.doesNotMatch(sys, /8\.6|7\.2/);
  assert.equal(seen.args?.store, false);
});

test("Saathi is sent the approved plan without the care team's notes, where the lab values are", async () => {
  // Notes like the planner writes them (samples/): lab values and open questions for the clinician only.
  const notes = {
    risks_spotted: ["The 2026-12-01 HbA1c of 8.6% and fasting glucose of 168 mg/dL warrant review.", "TSH 7.2 mIU/L needs interpretation."],
    assumptions_made: ["Roti size is unknown."], guidance_used: ["ADA Standards of Care"],
    questions_to_check: ["Glimepiride: ask about recent lows."], suggested_tests: ["For discussion with the doctor: creatinine with eGFR."],
  };
  const seen: { args?: Record<string, unknown> } = {};
  await respond({ ...full, plan: samplePlan({ for_clinician: notes }) }, { text: "aaj walk nahi ho paya" }, fakeAI(turn(), seen));
  const sys = String(seen.args?.instructions);
  const label = "Approved plan (JSON):\n";
  const sent = JSON.parse(sys.slice(sys.indexOf(label) + label.length)) as Record<string, unknown>;
  assert.deepEqual(Object.keys(sent).sort(), Object.keys(PlanDraft.shape).filter((k) => k !== "for_clinician").sort()); // all the rest
  assert.doesNotMatch(sys, /for_clinician|8\.6|168 mg|7\.2|Roti size is unknown|recent lows|creatinine/i);
  assert.match(sys, /Carry glucose tablets or sugar when walking/); // the client's own safety notes stay
});

test("the plan for Saathi leaves out only the care team's notes, and the stored plan is unchanged", () => {
  assert.equal(planForSaathi(null), null);
  const plan = samplePlan();
  const sent = planForSaathi(plan) as Record<string, unknown>;
  assert.equal("for_clinician" in sent, false);
  assert.ok("for_clinician" in plan);
  assert.deepEqual(sent.diet_plan, plan.diet_plan);
  assert.deepEqual(sent.medication_reminders, plan.medication_reminders);
});

// A new part added to the plan reaches Saathi unless planForSaathi leaves it out too: decide when adding one.
test("each part of the plan is either written for the client or the care team's notes", () => {
  assert.deepEqual(Object.keys(PlanDraft.shape).sort(),
    ["activity_plan", "client_summary", "daily_habits", "diet_plan", "for_clinician", "goals", "medication_reminders", "weekly_target_for_saathi"]);
});

test("a missed step with a reason is logged with that reason", async () => {
  const o = await respond(full, { text: "dukaan pe bheed thi, walk nahi ho paya" }, fakeAI(turn({ barrier: "work", barrier_detail: "shop crowded at lunch" })));
  assert.equal(o.kind, "coaching");
  assert.equal(o.effects.checkin?.on_plan, "no");
  assert.equal(o.effects.checkin?.barrier, "work");
  assert.equal(o.effects.checkin?.barrier_detail, "shop crowded at lunch");
  assert.equal(o.effects.request_review, undefined);
});

test("a reason given in a follow-up message is still logged", async () => {
  const o = await respond(full, { text: "guests the whole week" }, fakeAI(turn({ intent: "other", on_plan: "n/a", barrier: "social", barrier_detail: "guests all week" })));
  assert.equal(o.effects.checkin?.barrier, "social");
  assert.equal(o.effects.checkin?.on_plan, "n/a");
});

test("asking for a change starts a review, it never changes the plan itself", async () => {
  const o = await respond(full, { text: "haan, team se plan badalwa do" }, fakeAI(turn({ intent: "plan_question", on_plan: "n/a", plan_change_request: true, barrier: "work", barrier_detail: "shop hours" })));
  assert.match(o.effects.request_review?.note ?? "", /plan badalwa do/);
  assert.match(o.effects.request_review?.note ?? "", /shop hours/);
});

test("a greeting with no reason logs nothing", async () => {
  const o = await respond(full, { text: "namaste" }, fakeAI(turn({ intent: "greeting", on_plan: "n/a" })));
  assert.equal(o.effects.checkin, undefined);
});

test("the AI can still escalate an emergency the word list missed", async () => {
  const o = await respond(full, { text: "feeling very odd" }, fakeAI(turn({ red_flag: true, red_flag_reason: "Possible low sugar" })));
  assert.equal(o.kind, "urgent"); assert.equal(o.effects.alert?.severity, "urgent"); assert.equal(o.effects.checkin, undefined);
});

test("first message of the day: AI greeting and goal, then today's list from the plan", async () => {
  const seen: { args?: Record<string, unknown> } = {};
  const m = await dailyOpener(full, fakeAI({ text: "सुप्रभात राजेंद्र जी! कल नाश्ता बढ़िया रहा।", goal: "दोपहर के खाने के बाद 20 मिनट टहलना" }, seen));
  assert.match(m, /^सुप्रभात राजेंद्र जी! कल नाश्ता बढ़िया रहा।\n\n🎯 \*आज का लक्ष्य:\* दोपहर के खाने के बाद 20 मिनट टहलना\n\n\*आज की सूची\* \(दिन 9\)\n• साथी को बताएँ, नींद कैसी रही\n/);
  assert.match(m, /• दोपहर का खाना · 13:30\n• 20 मिनट टहलना\n• रात का खाना · 20:00\n• Tea without sugar/);
  assert.match(m, /"आज" टैब में टिक करें/);
  const sys = String(seen.args?.instructions);
  assert.match(sys, /FIRST message of the day/);
  assert.match(sys, /do not list the steps/);
});

test("first message of the day: an error when the AI writes something it must not", async () => {
  await assert.rejects(dailyOpener(full, fakeAI({ text: "This plan will cure your diabetes!", goal: "walk" })));
  await assert.rejects(dailyOpener(full, fakeAI({ text: "  ", goal: "walk" })));
  await assert.rejects(dailyOpener(full, fakeAI({ text: "Good morning!", goal: "Reverse diabetes this week" })));
  // An empty goal is fine: the list still comes.
  assert.match(await dailyOpener({ ...full, language: "en" }, fakeAI({ text: "Good morning Rajendra!", goal: "" })), /^Good morning Rajendra!\n\n\*Today's list\* \(day 9\)\n/);
});

test("the chat ticks off steps the client says they did, only real ones from today's list", async () => {
  const o = await respond(full, { text: "lunch ho gaya, plan jaisa, aur 10 min walk" }, fakeAI(turn({ intent: "meal_text", on_plan: "yes",
    done_items: ["meal:lunch", "habit:9", "meal:lunch"], partly_items: ["walk", "meal:lunch", "bogus"] })));
  assert.deepEqual(o.effects.ticks, [{ item: "meal:lunch", status: "done" }, { item: "walk", status: "partly" }]);
  const none = await respond(full, { text: "namaste" }, fakeAI(turn({ intent: "greeting", on_plan: "n/a" })));
  assert.equal(none.effects.ticks, undefined);
  const urgent = await respond(full, { text: "feeling very odd" }, fakeAI(turn({ red_flag: true, red_flag_reason: "x", done_items: ["walk"] })));
  assert.equal(urgent.effects.ticks, undefined);
});

test("fixed first messages in each language and time of day", () => {
  const morning = new Date("2026-12-20T02:00:00Z"), evening = new Date("2026-12-20T14:00:00Z"); // 07:30 and 19:30 in India
  assert.match(openerFallback("hi", "Rajendra", 9, morning), /सुप्रभात Rajendra जी!.*दिन 9/);
  assert.match(openerFallback("kn", "Rajendra", 9, evening), /ಶುಭ ಸಂಜೆ Rajendra!.*9ನೇ ದಿನ/);
  assert.match(openerFallback("en", "Rajendra", null, evening), /^Good evening Rajendra! Did you manage your walk today\?/);
  assert.match(openerFallback("xx", "Rajendra", 2, morning), /^Good morning/);
  const items = dayItems(samplePlan(), { programmeDay: 2 });
  assert.match(openerFallback("en", "Rajendra", 2, morning, items), /\n\n🎯 \*Today's goal:\* Walk 20 minutes\n\n\*Today's list\* \(day 2\)\n• Tell Saathi how you slept\n/);
  assert.match(openerFallback("kn", "Rajendra", 2, morning, items), /🎯 \*ಇಂದಿನ ಗುರಿ:\* 20 ನಿಮಿಷ ನಡಿಗೆ/);
});
