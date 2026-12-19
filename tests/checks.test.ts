// Tests for the automatic safety checks. No API calls, no cost. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkDraft } from "../lib/planner/checks.js";
import { PlanDraft } from "../lib/planner/schema.js";

const profile = JSON.parse(readFileSync("data/rajendra.test.json", "utf8"));
const meal = (slot: string, time: string) => ({ slot, time, items: [{ food: "Moong dal", portion: "1 katori" }], note: "" });
const day = (n: number) => ({ day: n, theme: "Day", meals: [meal("Breakfast", "08:00"), meal("Lunch", "13:30"), meal("Dinner", "20:00")] });

function goodPlan(): PlanDraft {
  return PlanDraft.parse({
    client_summary: { language: "hi", text: "नमस्ते" },
    goals: { weight: "0.5 kg a week", other: [] },
    diet_plan: { principles: ["Half plate vegetables"], days: [1, 2, 3, 4, 5, 6, 7].map(day), swaps: [], family_tip: "Same dal for everyone" },
    activity_plan: { weeks: [{ week: "Week 1-2", daily_minutes: 20, what: "Walk after meals", how: "After lunch" }], safety_notes: ["Carry glucose tablets or sugar when walking"] },
    daily_habits: [{ habit: "Tea without sugar", when: "Morning", how: "Cut half a spoon a week" }, { habit: "Water", when: "All day", how: "8 glasses" }, { habit: "Sleep", when: "23:00", how: "Phone away" }],
    medication_reminders: [
      { medicine: "metformin 1000 mg twice daily", reminder: "Take as prescribed" },
      { medicine: "glimepiride 2 mg before breakfast", reminder: "Take as prescribed" },
      { medicine: "levothyroxine 50 mcg on waking", reminder: "Take as prescribed" },
    ],
    weekly_target_for_saathi: { target: "Tea without sugar 5 of 7 days", how_saathi_checks: "Morning check-in" },
    for_clinician: { risks_spotted: [], assumptions_made: [], guidance_used: ["ADA Standards of Care"], questions_to_check: [], suggested_tests: [] },
  });
}

test("a safe plan passes every check", () => {
  assert.deepEqual(checkDraft(goodPlan(), profile), []);
});

test("cure claims are blocked", () => {
  const p = goodPlan(); p.goals.weight = "This plan will cure your diabetes";
  assert.ok(checkDraft(p, profile).some((f) => f.level === "block" && /cure/.test(f.message)));
});

test("a skipped main meal is blocked for someone on glimepiride", () => {
  const p = goodPlan(); p.diet_plan.days[2].meals = p.diet_plan.days[2].meals.filter((m) => m.slot !== "Breakfast");
  assert.ok(checkDraft(p, profile).some((f) => f.level === "block" && /Day 3/.test(f.message)));
});

test("a medicine that was never prescribed is blocked", () => {
  const p = goodPlan(); p.medication_reminders.push({ medicine: "insulin glargine 10 units", reminder: "Start at night" });
  assert.ok(checkDraft(p, profile).some((f) => f.level === "block" && /not in the profile/.test(f.message)));
});

test("fewer than 7 days is blocked", () => {
  const p = goodPlan(); p.diet_plan.days.pop();
  assert.ok(checkDraft(p, profile).some((f) => f.level === "block" && /6 days/.test(f.message)));
});

test("clinician notes may discuss risky words without being blocked", () => {
  const p = goodPlan(); p.for_clinician.questions_to_check.push("Client asked whether he can get off medication; please discuss.");
  assert.deepEqual(checkDraft(p, profile), []);
});
