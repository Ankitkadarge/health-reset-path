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

const turn = (o: Record<string, unknown> = {}) => ({
  intent: "movement", reply: "कोई बात नहीं! दुकान पर भीड़ में चलना मुश्किल है।", on_plan: "no", assessment_notes: "No walk today",
  barrier: "none", barrier_detail: "", plan_change_request: false, flag_for_review: false, review_reason: "", red_flag: false, red_flag_reason: "", ...o,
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
  assert.match(sys, /Rajendra/);
  assert.doesNotMatch(sys, /TEST/);
  assert.doesNotMatch(sys, /8\.6|hba1c|7\.2/i); // labs stay with the clinician
  assert.equal(seen.args?.store, false);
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

test("first message of the day: AI text when safe, error when not", async () => {
  const seen: { args?: Record<string, unknown> } = {};
  assert.equal(await dailyOpener(full, fakeAI({ text: "सुप्रभात राजेंद्र जी! कल नाश्ता बढ़िया रहा।" }, seen)), "सुप्रभात राजेंद्र जी! कल नाश्ता बढ़िया रहा।");
  assert.match(String(seen.args?.instructions), /FIRST message of the day/);
  await assert.rejects(dailyOpener(full, fakeAI({ text: "This plan will cure your diabetes!" })));
  await assert.rejects(dailyOpener(full, fakeAI({ text: "  " })));
});

test("fixed first messages in each language and time of day", () => {
  const morning = new Date("2026-12-20T02:00:00Z"), evening = new Date("2026-12-20T14:00:00Z"); // 07:30 and 19:30 in India
  assert.match(openerFallback("hi", "Rajendra", 9, morning), /सुप्रभात Rajendra जी!.*दिन 9/);
  assert.match(openerFallback("kn", "Rajendra", 9, evening), /ಶುಭ ಸಂಜೆ Rajendra!.*9ನೇ ದಿನ/);
  assert.match(openerFallback("en", "Rajendra", null, evening), /^Good evening Rajendra! Did you manage your walk today\?/);
  assert.match(openerFallback("xx", "Rajendra", 2, morning), /^Good morning/);
});
