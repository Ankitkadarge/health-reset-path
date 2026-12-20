// The review agent with a fake AI: what it sends, and how it treats each kind of answer. No network, no cost.
import { test } from "node:test";
import assert from "node:assert/strict";
import { reviewPlan, reviewUserMessage, type PlanReview, type ReviewInput } from "../lib/planner/review.js";
import { adherence } from "../lib/planner/adherence.js";
import { samplePlan, sampleProfile } from "./fixtures.js";

const checkins = [
  { at: "2026-12-18T08:00:00Z", type: "movement", on_plan: "no", barrier: "work", barrier_detail: "shop busiest 1 to 4 pm" },
  { at: "2026-12-19T08:00:00Z", type: "movement", on_plan: "no", barrier: "work", barrier_detail: "no one to watch the counter" },
  { at: "2026-12-19T09:00:00Z", type: "meal_photo", on_plan: "yes" },
];
const input: ReviewInput = {
  today: "2026-12-20", trigger: "client", client_note: "Lunch walk is impossible at the shop",
  programme: { months: 6, day: 9 }, profile: sampleProfile, plan: { version: 1, plan: samplePlan() },
  adherence: adherence(checkins, 14, new Date("2026-12-20T10:00:00Z")), checkins, client_messages: ["Lunch walk is impossible at the shop"],
};

function review(overrides: Partial<PlanReview> = {}): PlanReview {
  return {
    summary: "Meals on plan; walks missed on 2 of 2 days.", working: ["Breakfast on plan"],
    blockers: [{ category: "work", what: "10-minute walk after lunch", root_cause: "Shop is busiest from 1 to 4 pm", evidence: "shop busiest 1 to 4 pm" }],
    medical_concerns: [], decision: "revise", recommended_change: "Move the walk to 11:00 and 17:00 in two 5-minute parts.",
    changes_list: ["Walk: 2 x 5 minutes at 11:00 and 17:00"], changes_for_client: { language: "hi", text: "आपका नाश्ता बढ़िया चल रहा है।" },
    revised_plan: samplePlan(), ...overrides,
  };
}

function fakeAI(answer: object, seen: { args?: Record<string, unknown> } = {}) {
  return { responses: { stream: (args: Record<string, unknown>) => { seen.args = args; return { finalResponse: async () => ({ output: [], model: "test-model", usage: { input_tokens: 10, output_tokens: 20 }, ...answer }) }; } } } as never;
}

test("sends the review with store:false and the client's own words", async () => {
  const seen: { args?: Record<string, unknown> } = {};
  await reviewPlan(input, fakeAI({ output_parsed: review() }, seen));
  assert.equal(seen.args?.store, false);
  assert.deepEqual(seen.args?.reasoning, { effort: "medium" });
  const msg = String(seen.args?.input);
  assert.match(msg, /The client asked for the plan to be adjusted/);
  assert.match(msg, /Lunch walk is impossible at the shop/);
  assert.match(msg, /shop busiest 1 to 4 pm/);
  assert.match(String(seen.args?.instructions), /root causes|ROOT CAUSES/i);
});

test("a revision comes back with the new plan and its safety checks", async () => {
  const r = await reviewPlan(input, fakeAI({ output_parsed: review() }));
  assert.ok(r.revised);
  assert.deepEqual(r.findings, []);
  assert.equal(r.ai_model, "test-model");
});

test("the safety checks still run on a revised plan", async () => {
  const bad = samplePlan({ goals: { weight: "Guaranteed 10 kg in a month", other: [] } });
  const r = await reviewPlan(input, fakeAI({ output_parsed: review({ revised_plan: bad }) }));
  assert.ok(r.findings.some((f) => f.level === "block" && /guarantee/i.test(f.message)));
});

test("revise without a plan, or keep with a plan, means no new version", async () => {
  assert.equal((await reviewPlan(input, fakeAI({ output_parsed: review({ revised_plan: null }) }))).revised, null);
  assert.equal((await reviewPlan(input, fakeAI({ output_parsed: review({ decision: "keep" }) }))).revised, null);
});

test("an unfinished answer is an error, never a half plan", async () => {
  await assert.rejects(reviewPlan(input, fakeAI({ incomplete_details: { reason: "max_output_tokens" }, output_parsed: null })), /did not finish/);
});

test("milestone reviews are labelled for the AI", () => {
  assert.match(reviewUserMessage({ ...input, trigger: "day7", client_note: null }), /Day 7 milestone review/);
  assert.doesNotMatch(reviewUserMessage({ ...input, trigger: "day7", client_note: null }), /What the client said/);
});
