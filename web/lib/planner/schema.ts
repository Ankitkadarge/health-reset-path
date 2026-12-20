// COPY of ../lib/planner/schema.ts. Do not edit here: edit the original and run npm run sync:planner.
// The shape every plan draft must have. Claude is made to answer in exactly this shape,
// and we check it again here before anything is saved.
import { z } from "zod";

const Portion = z.object({
  food: z.string().describe("Food item, in plain words, e.g. 'Moong dal'"),
  portion: z.string().describe("Household measure, e.g. '1 katori (150 ml)', '2 small rotis', '1 cup tea without sugar'"),
});

const Meal = z.object({
  slot: z.string().describe("e.g. Early morning, Breakfast, Mid-morning, Lunch, Evening snack, Dinner, Bedtime"),
  time: z.string().describe("Clock time in 24h HH:MM, fitted to the client's wake and sleep times"),
  items: z.array(Portion),
  note: z.string().describe("One short practical tip for this meal, or empty string"),
});

const Day = z.object({
  day: z.number().int().describe("1 to 7"),
  theme: z.string().describe("A short friendly label for the day, e.g. 'Besan chilla day'"),
  meals: z.array(Meal),
});

export const PlanDraft = z.object({
  client_summary: z.object({
    language: z.string().describe("ISO code of the client's language, e.g. 'hi'"),
    text: z.string().describe("4 to 6 short lines in the client's own language, warm and simple, shown to the client in the app once a clinician approves. No medical claims."),
  }),
  goals: z.object({
    weight: z.string().describe("Gradual goal, e.g. '0.5 kg a week, aiming for 5% of body weight in 6 months'"),
    other: z.array(z.string()).describe("Other gentle goals, e.g. 'Fasting glucose trending down at next test'"),
  }),
  diet_plan: z.object({
    principles: z.array(z.string()).describe("4 to 6 simple rules behind the plan, in plain words"),
    days: z.array(Day).describe("Exactly 7 days"),
    swaps: z.array(z.object({ from: z.string(), to: z.string(), why: z.string() })).describe("Small, realistic swaps from the client's current habits"),
    family_tip: z.string().describe("How this fits a shared family kitchen"),
  }),
  activity_plan: z.object({
    weeks: z.array(z.object({
      week: z.string().describe("e.g. 'Week 1-2'"),
      daily_minutes: z.number().int(),
      what: z.string().describe("What to do, e.g. '10-minute walk after lunch and dinner'"),
      how: z.string().describe("How to fit it into the day"),
    })).describe("A gentle build-up over 4 to 8 weeks"),
    safety_notes: z.array(z.string()).describe("e.g. carry a sugar source while walking if on glimepiride"),
  }),
  daily_habits: z.array(z.object({
    habit: z.string(),
    when: z.string(),
    how: z.string(),
  })).describe("3 to 5 habits"),
  medication_reminders: z.array(z.object({
    medicine: z.string().describe("Copied exactly as listed in the profile"),
    reminder: z.string().describe("A reminder that repeats the prescribed timing only. Never a change."),
  })).describe("One per prescribed medicine. Remind only, never change dose or timing."),
  weekly_target_for_saathi: z.object({
    target: z.string().describe("One clear thing Saathi tracks this week, e.g. 'Tea without sugar on 5 of 7 days'"),
    how_saathi_checks: z.string(),
  }),
  for_clinician: z.object({
    risks_spotted: z.array(z.string()),
    assumptions_made: z.array(z.string()),
    guidance_used: z.array(z.string()).describe("Named guidelines, e.g. 'ADA Standards of Care in Diabetes', 'RSSDI clinical practice recommendations', 'ICMR-NIN Dietary Guidelines for Indians'"),
    questions_to_check: z.array(z.string()),
    suggested_tests: z.array(z.string()).describe("Tests to discuss with the doctor, if labs are missing or old; else empty"),
  }),
});

export type PlanDraft = z.infer<typeof PlanDraft>;
