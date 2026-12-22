// COPY of ../lib/saathi/brief.ts. Do not edit here: edit the original and run npm run sync:planner.
// Turns what we know about a client into short lines for Saathi's instructions.
// Only what Saathi needs to coach: routine, food, own goal, medicines for reminders, and the approved plan without the
// care team's notes. No lab values, no phone or email.
import type { CheckinLite } from "../planner/adherence";
import { planDayIndex } from "../planner/day";

const str = (v: unknown): string =>
  Array.isArray(v) ? v.map(str).filter(Boolean).join(", ") : typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "";
const join = (items: (string | false | null | undefined)[], sep = "; ") => items.filter(Boolean).join(sep);

export function profileLines(p: Record<string, unknown> | null | undefined): string[] {
  if (!p || typeof p !== "object") return [];
  const l = (p.lifestyle && typeof p.lifestyle === "object" ? p.lifestyle : {}) as Record<string, unknown>;
  const out: string[] = [];
  const who = join([str(p.age) && `${str(p.age)} years old`, str(p.sex)], ", ");
  if (who) out.push(`About them: ${who}`);
  if (str(p.conditions)) out.push(`Conditions: ${str(p.conditions)}`);
  if (str(p.medications)) out.push(`Medicines, exactly as their doctor prescribed (for reminders only, never advice): ${str(p.medications)}`);
  if (str(p.allergies)) out.push(`Allergies or foods to avoid: ${str(p.allergies)}`);
  const routine = join([str(l.wake) && `wakes ${str(l.wake)}`, str(l.sleep) && `sleeps ${str(l.sleep)}`, str(l.work) && `work: ${str(l.work)}`,
    str(l.time_available_min_per_day) && `${str(l.time_available_min_per_day)} minutes a day for activity`]);
  if (routine) out.push(`Daily routine: ${routine}`);
  const food = join([join([str(l.diet_type), str(l.region)], ", "), str(l.diet) && `usually eats: ${str(l.diet)}`]);
  if (food) out.push(`Food: ${food}`);
  if (str(l.activity)) out.push(`Activity before the programme: ${str(l.activity)}`);
  const habits = join([str(l.smoking) && `smoking: ${str(l.smoking)}`, str(l.alcohol) && `alcohol: ${str(l.alcohol)}`]);
  if (habits) out.push(`Habits: ${habits}`);
  if (str(p.goals)) out.push(`Their own goal: ${str(p.goals)}`);
  return out;
}

type PlanLike = { diet_plan?: { days?: { day: number; theme?: string; meals?: { slot: string; time: string; items?: { food: string; portion: string }[] }[] }[] };
  weekly_target_for_saathi?: { target?: string } };

/** Today's meals from the plan, as short lines. Day 1 is the day the plan was approved (India time). */
export function todayFromPlan(plan: unknown, approvedAt: string | null | undefined, now: Date = new Date()) {
  const days = (plan as PlanLike | null)?.diet_plan?.days;
  if (!Array.isArray(days) || days.length === 0) return null;
  const d = days[planDayIndex(approvedAt, days.length, now)];
  return {
    day: d.day,
    theme: d.theme ?? "",
    meals: (d.meals ?? []).map((m) => `${m.time} ${m.slot}: ${(m.items ?? []).map((i) => `${i.food} (${i.portion})`).join(", ")}`),
  };
}

/** The approved plan as Saathi is sent it: every part written for the client, but not the care team's notes
 *  (for_clinician: risks spotted, assumptions, questions to check and suggested tests). Those hold the client's lab
 *  values and the clinician's open questions about medicines. The client never sees them, and Saathi must not discuss them. */
export function planForSaathi(plan: unknown): unknown {
  if (!plan || typeof plan !== "object" || Array.isArray(plan)) return plan;
  const forClient = { ...(plan as Record<string, unknown>) };
  delete forClient.for_clinician;
  return forClient;
}

export function weeklyTarget(plan: unknown): string | null {
  return (plan as PlanLike | null)?.weekly_target_for_saathi?.target?.trim() || null;
}

/** One line per check-in, oldest first, for Saathi to see the week at a glance. */
export function checkinLines(checkins: CheckinLite[] | null | undefined): string[] {
  return (checkins ?? []).slice(-25).map((c) => {
    const when = new Date(c.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    const reason = c.barrier ? ` · reason: ${c.barrier}${c.barrier_detail ? ` (${c.barrier_detail})` : ""}` : "";
    return `${when} · ${c.type.replace("_", " ")} · on plan: ${c.on_plan}${c.notes ? ` · ${c.notes}` : ""}${reason}`;
  });
}

/** The same reason for a missed step 3 or more times in the check-ins given (normally the last 7 days). */
export function recurringBarrier(checkins: CheckinLite[] | null | undefined): { category: string; count: number } | null {
  const counts = new Map<string, number>();
  for (const c of checkins ?? []) if (c.barrier) counts.set(c.barrier, (counts.get(c.barrier) ?? 0) + 1);
  const [top] = [...counts].sort((a, b) => b[1] - a[1]);
  return top && top[1] >= 3 ? { category: top[0], count: top[1] } : null;
}
