// COPY of ../lib/planner/day.ts. Do not edit here: edit the original and run npm run sync:planner.
// Days in India time. Day 1 of a plan is the day a clinician approved it; the 7-day meal plan then repeats.

/** The calendar date in India, as YYYY-MM-DD. */
export function istDate(d: Date | string): string {
  return new Date(d).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

/** Whole days between two moments, counted in India dates (0 = the same day). */
export function daysSince(from: Date | string, now: Date = new Date()): number {
  return Math.max(0, Math.round((Date.parse(istDate(now)) - Date.parse(istDate(from))) / 86_400_000));
}

/** Which day of the meal plan is today: 0-based index into plan.diet_plan.days. */
export function planDayIndex(approvedAt: Date | string | null | undefined, length = 7, now: Date = new Date()): number {
  if (!approvedAt || length < 1) return 0;
  return daysSince(approvedAt, now) % length;
}

/** The hour of the day in India, 0 to 23. */
export function istHour(now: Date = new Date()): number {
  return Number(now.toLocaleString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hour12: false })) % 24;
}
