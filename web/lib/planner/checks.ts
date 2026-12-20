// COPY of ../lib/planner/checks.ts. Do not edit here: edit the original and run npm run sync:planner.
// Automatic safety checks on every draft. They never approve anything: they only tell the clinician what to look at.
// A "block" means the draft breaks a non-negotiable rule and should be redrafted.
import type { PlanDraft } from "./schema";

export type Finding = { level: "block" | "warn"; message: string };

const BANNED = [/\bcure[sd]?\b/i, /guarantee/i, /reverse (your )?diabetes/i, /get off (your )?medication/i, /stop (taking )?(your )?medicine/i];
const SULFONYLUREA_OR_INSULIN = /glimepiride|gliclazide|glibenclamide|glipizide|tolbutamide|insulin/i;

/** True if a client-facing text uses wording the programme never uses (cure, guaranteed, reverse diabetes...). */
export function hasBannedWording(text: string): boolean {
  return BANNED.some((p) => p.test(text));
}

function allText(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(allText);
  if (value && typeof value === "object") return Object.values(value).flatMap(allText);
  return [];
}

export function checkDraft(plan: PlanDraft, profile: { medications?: string[] }): Finding[] {
  const out: Finding[] = [];
  const text = allText({ ...plan, for_clinician: undefined }); // the clinician section may discuss these words

  for (const pattern of BANNED)
    for (const t of text) if (pattern.test(t)) out.push({ level: "block", message: `Banned wording (${pattern.source}): "${t.slice(0, 120)}"` });

  if (plan.diet_plan.days.length !== 7) out.push({ level: "block", message: `Meal plan has ${plan.diet_plan.days.length} days, not 7.` });

  const meds = profile.medications ?? [];
  const hypoRisk = meds.some((m) => SULFONYLUREA_OR_INSULIN.test(m));
  for (const d of plan.diet_plan.days) {
    const main = d.meals.filter((m) => /breakfast|lunch|dinner/i.test(m.slot));
    if (main.length < 3) out.push({ level: hypoRisk ? "block" : "warn", message: `Day ${d.day} has ${main.length} main meals${hypoRisk ? " but the client takes a medicine with low-sugar risk" : ""}.` });
  }

  const habits = plan.daily_habits.length;
  if (habits < 3 || habits > 5) out.push({ level: "warn", message: `${habits} daily habits (expected 3 to 5).` });

  for (const m of meds) {
    const name = m.split(/\s+/)[0].toLowerCase();
    if (!plan.medication_reminders.some((r) => r.medicine.toLowerCase().includes(name)))
      out.push({ level: "warn", message: `No reminder for prescribed medicine "${m}".` });
  }
  for (const r of plan.medication_reminders) {
    const name = r.medicine.split(/\s+/)[0].toLowerCase();
    if (!meds.some((m) => m.toLowerCase().includes(name)))
      out.push({ level: "block", message: `Reminder for a medicine that is not in the profile: "${r.medicine}".` });
  }

  if (hypoRisk && !plan.activity_plan.safety_notes.some((n) => /sugar|glucose|hypo|low/i.test(n)))
    out.push({ level: "warn", message: "Client has low-sugar risk but the activity safety notes do not mention carrying a sugar source." });

  if (plan.for_clinician.guidance_used.length === 0) out.push({ level: "warn", message: "No guidance listed for the clinician." });

  return out;
}
