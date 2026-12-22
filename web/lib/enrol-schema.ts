// The enrolment wizard's answers. Checked in the browser for friendly messages and again on the server,
// which is the source of truth. Also turns the answers into the profile the planner and the staff pages read
// (same keys as the staff intake form, plus the client's own goal, smoking and alcohol).
import { z } from "zod";
import { CONDITIONS, LANGS } from "./i18n";
import { normalisePhone } from "./signup-schema";

export const ENROL_CONSENT_VERSION = "v4-2026-12-20-webapp";
/** The consent text version to record. "+demo": the person agreed to the demo wording (plan shown before a clinician
 *  reviews it). The database releases a demo plan only for these (supabase/migrations/20261222200000_demo_plans.sql). */
export function consentVersion(demo: boolean): string {
  return demo ? `${ENROL_CONSENT_VERSION}+demo` : ENROL_CONSENT_VERSION;
}

const text = (max: number) => z.string().trim().max(max).default("");
const optNum = (min: number, max: number) =>
  z.string().trim().max(12).default("")
    .refine((v) => v === "" || (Number.isFinite(Number(v)) && Number(v) >= min && Number(v) <= max), { message: "number" })
    .transform((v) => (v === "" ? null : Number(v)));
const time = z.string().trim().default("").refine((v) => v === "" || /^([01]\d|2[0-3]):[0-5]\d$/.test(v), { message: "time" });

export const SEXES = ["male", "female", "other"] as const;
export const DIET_TYPES = ["vegetarian", "eggetarian", "non_vegetarian", "vegan", "jain"] as const;
export const ACTIVITY = ["sedentary", "light", "moderate", "active"] as const;
export const SMOKING = ["no", "yes", "quit"] as const;
export const ALCOHOL = ["no", "sometimes", "regularly"] as const;
export const MONTHS = ["3", "6", "12"] as const;

export const enrolSchema = z.object({
  consent: z.literal(true),
  // About you
  name: z.string().trim().min(1).max(100),
  phone: z.string().transform((v, ctx) => {
    const p = normalisePhone(v);
    if (!p) { ctx.addIssue({ code: "custom", message: "phone" }); return z.NEVER; }
    return p;
  }),
  language: z.enum(LANGS),
  age: z.coerce.number().int().min(18).max(100),
  sex: z.enum([...SEXES, ""] as const).default(""),
  programme_months: z.enum(MONTHS),
  // Health
  conditions: z.array(z.enum(CONDITIONS)).min(1).max(CONDITIONS.length),
  other_condition: text(200),
  history: text(1000),
  medications: text(2000),
  allergies: text(500),
  height_cm: optNum(100, 230),
  weight_kg: optNum(25, 300),
  waist_cm: optNum(40, 200),
  bp: z.string().trim().max(15).default("").refine((v) => v === "" || /^\d{2,3}\s*\/\s*\d{2,3}$/.test(v), { message: "bp" }),
  // Blood work (self-reported; a report can be uploaded too)
  labs_date: z.string().trim().default("").refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), { message: "date" }),
  hba1c_pct: optNum(3, 20),
  fasting_glucose_mgdl: optNum(30, 700),
  tsh_miu_l: optNum(0, 200),
  ldl_mgdl: optNum(10, 500),
  hdl_mgdl: optNum(5, 200),
  triglycerides_mgdl: optNum(20, 5000),
  creatinine_mgdl: optNum(0.1, 20),
  egfr: optNum(1, 200),
  // Daily life
  wake: time,
  sleep: time,
  region: text(80),
  diet_type: z.enum([...DIET_TYPES, ""] as const).default(""),
  meal_breakfast: text(300),
  meal_lunch: text(300),
  meal_snack: text(300),
  meal_dinner: text(300),
  tea_coffee: text(200),
  activity: z.enum([...ACTIVITY, ""] as const).default(""),
  activity_note: text(300),
  work: text(200),
  minutes_per_day: optNum(0, 240),
  smoking: z.enum([...SMOKING, ""] as const).default(""),
  alcohol: z.enum([...ALCOHOL, ""] as const).default(""),
  goal: text(300),
  notes: text(1000),
}).superRefine((v, ctx) => {
  if (v.conditions.includes("other") && !v.other_condition) ctx.addIssue({ code: "custom", path: ["other_condition"], message: "other" });
});

export type EnrolInput = z.input<typeof enrolSchema>;
export type EnrolValues = z.output<typeof enrolSchema>;
export type EnrolField = keyof EnrolInput;

/** The fields that need fixing, from zod's issues. */
export function enrolErrors(error: z.ZodError): EnrolField[] {
  return [...new Set(error.issues.map((i) => String(i.path[0]) as EnrolField))];
}

/** Every answer as the form holds it (strings), with nothing filled in. */
export function emptyAnswers(language: (typeof LANGS)[number], months: string): Record<EnrolField, string | string[] | boolean> {
  const keys = Object.keys(enrolSchema.shape) as EnrolField[];
  const a = Object.fromEntries(keys.map((k) => [k, ""])) as Record<EnrolField, string | string[] | boolean>;
  return { ...a, consent: false, conditions: [], language, programme_months: (MONTHS as readonly string[]).includes(months) ? months : "6" };
}

const CONDITION_EN: Record<(typeof CONDITIONS)[number], string> = {
  type2_diabetes: "type 2 diabetes", prediabetes: "prediabetes", obesity: "obesity or overweight", thyroid: "thyroid condition",
  high_bp: "high blood pressure", high_cholesterol: "high cholesterol", pcos: "PCOS", other: "other",
};
const lines = (s: string) => s.split(/\r?\n/).map((x) => x.trim()).filter(Boolean).slice(0, 20);
const compact = <T extends Record<string, unknown>>(o: T) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== "" && v !== null && v !== undefined && !(Array.isArray(v) && v.length === 0)));

/** The profile saved for the planner and the care team. First name only: the full name stays on the sign-up record. */
export function buildProfile(v: EnrolValues): Record<string, unknown> {
  const diet = [
    v.meal_breakfast && `Breakfast: ${v.meal_breakfast}`, v.meal_lunch && `Lunch: ${v.meal_lunch}`,
    v.meal_snack && `Evening snack: ${v.meal_snack}`, v.meal_dinner && `Dinner: ${v.meal_dinner}`, v.tea_coffee && `Tea/coffee: ${v.tea_coffee}`,
  ].filter(Boolean).join("; ");
  const labs = compact({
    date: v.labs_date, hba1c_pct: v.hba1c_pct, fasting_glucose_mgdl: v.fasting_glucose_mgdl, tsh_miu_l: v.tsh_miu_l,
    ldl_mgdl: v.ldl_mgdl, hdl_mgdl: v.hdl_mgdl, triglycerides_mgdl: v.triglycerides_mgdl, creatinine_mgdl: v.creatinine_mgdl, egfr: v.egfr,
  });
  return compact({
    name: v.name.split(/\s+/)[0],
    age: v.age,
    sex: v.sex,
    language: v.language,
    programme_months: Number(v.programme_months),
    height_cm: v.height_cm, weight_kg: v.weight_kg, waist_cm: v.waist_cm, bp: v.bp.replace(/\s/g, ""),
    conditions: [...v.conditions.filter((c) => c !== "other").map((c) => CONDITION_EN[c]), ...(v.other_condition ? [v.other_condition] : [])],
    history: v.history,
    medications: lines(v.medications),
    allergies: v.allergies,
    labs: Object.keys(labs).length ? { ...labs, source: "self-reported" } : undefined,
    lifestyle: compact({
      wake: v.wake, sleep: v.sleep, region: v.region, diet_type: v.diet_type.replace("_", "-"), diet,
      activity: [v.activity, v.activity_note].filter(Boolean).join(": "), work: v.work,
      time_available_min_per_day: v.minutes_per_day, smoking: v.smoking, alcohol: v.alcohol,
    }),
    goals: v.goal,
    notes: v.notes,
  });
}

/** True when there are no blood test results from the last 3 months. */
export function labsMissingOrOld(date: string, values: (string | number | null | undefined)[], today = new Date()): boolean {
  if (!values.some((x) => x !== "" && x !== null && x !== undefined)) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return true;
  return today.getTime() - Date.parse(date) > 92 * 86_400_000;
}
