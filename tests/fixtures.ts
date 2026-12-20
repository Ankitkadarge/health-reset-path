// Shared test data: a small, valid plan for the synthetic Rajendra (TEST) profile. Not a test file itself.
import { PlanDraft } from "../lib/planner/schema.js";

const meal = (slot: string, time: string, food = "Moong dal") => ({ slot, time, items: [{ food, portion: "1 katori" }], note: "" });
const day = (n: number) => ({ day: n, theme: `Theme ${n}`, meals: [meal("Breakfast", "08:00", `Besan chilla ${n}`), meal("Lunch", "13:30"), meal("Dinner", "20:00")] });

export function samplePlan(overrides: Partial<PlanDraft> = {}): PlanDraft {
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
    ...overrides,
  });
}

export const sampleProfile = {
  age: 55, sex: "male", height_cm: 168, weight_kg: 88, waist_cm: 104, bp: "138/88",
  conditions: ["type 2 diabetes (10 yrs)", "hypothyroidism (new)", "obesity"],
  medications: ["metformin 1000 mg twice daily", "glimepiride 2 mg before breakfast", "levothyroxine 50 mcg on waking"],
  labs: { hba1c_pct: 8.6, fasting_glucose_mgdl: 168, tsh_miu_l: 7.2 },
  lifestyle: { wake: "06:00", sleep: "23:30", diet_type: "vegetarian", region: "North Indian", diet: "2 rotis + rice at lunch, tea with sugar x3",
    activity: "sedentary, 2,000 steps", work: "shop owner, sits 9 hrs", time_available_min_per_day: 30, smoking: "no", alcohol: "no" },
  goals: "Walk my daughter to college without getting tired",
};
