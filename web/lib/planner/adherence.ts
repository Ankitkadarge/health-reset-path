// COPY of ../lib/planner/adherence.ts. Do not edit here: edit the original and run npm run sync:planner.
// How well the plan is going, from the client's check-ins. Plain arithmetic, no AI:
// the review agent and the staff pages read these numbers, so they must be easy to check by hand.
// yes = 1, partly = 0.5, no = 0. Check-ins rated "n/a" (greetings, questions) are not counted.

export const BARRIERS = ["time", "work", "family_meals", "eating_out", "travel", "social", "taste", "hunger", "cost", "health", "mood", "knowledge", "other"] as const;
export type Barrier = (typeof BARRIERS)[number];

export type CheckinLite = {
  at: string;
  type: string;
  on_plan: "yes" | "partly" | "no" | "n/a" | string;
  notes?: string | null;
  barrier?: string | null;
  barrier_detail?: string | null;
};

export type AreaStats = { yes: number; partly: number; no: number; pct: number | null };
export type Adherence = {
  window_days: number;
  rated: number;
  overall_pct: number | null;
  days_with_checkin: number;
  by_area: Record<"meals" | "movement" | "medication" | "sleep" | "other", AreaStats>;
  barriers: { category: string; count: number; examples: string[] }[];
};

const AREA: Record<string, keyof Adherence["by_area"]> = {
  meal_photo: "meals", free_text: "other", sleep: "sleep", movement: "movement", medication: "medication", mood: "other",
};
const score = (o: string) => (o === "yes" ? 1 : o === "partly" ? 0.5 : o === "no" ? 0 : null);
const pct = (sum: number, n: number) => (n ? Math.round((100 * sum) / n) : null);
const istDay = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

export function adherence(checkins: CheckinLite[], windowDays: number, now = new Date()): Adherence {
  const since = now.getTime() - windowDays * 86_400_000;
  const inWindow = checkins.filter((c) => new Date(c.at).getTime() >= since);
  const areas: Adherence["by_area"] = {
    meals: { yes: 0, partly: 0, no: 0, pct: null }, movement: { yes: 0, partly: 0, no: 0, pct: null },
    medication: { yes: 0, partly: 0, no: 0, pct: null }, sleep: { yes: 0, partly: 0, no: 0, pct: null },
    other: { yes: 0, partly: 0, no: 0, pct: null },
  };
  let sum = 0, rated = 0;
  const sums: Record<string, number> = {};
  for (const c of inWindow) {
    const s = score(c.on_plan);
    if (s === null) continue;
    const area = AREA[c.type] ?? "other";
    areas[area][c.on_plan as "yes" | "partly" | "no"]++;
    sums[area] = (sums[area] ?? 0) + s;
    sum += s; rated++;
  }
  for (const [k, a] of Object.entries(areas)) a.pct = pct(sums[k] ?? 0, a.yes + a.partly + a.no);

  const groups = new Map<string, { count: number; examples: string[] }>();
  for (const c of inWindow) {
    if (!c.barrier) continue;
    const g = groups.get(c.barrier) ?? { count: 0, examples: [] };
    g.count++;
    const ex = (c.barrier_detail || c.notes || "").trim();
    if (ex && g.examples.length < 3 && !g.examples.includes(ex)) g.examples.push(ex);
    groups.set(c.barrier, g);
  }
  return {
    window_days: windowDays,
    rated,
    overall_pct: pct(sum, rated),
    days_with_checkin: new Set(inWindow.map((c) => istDay(c.at))).size,
    by_area: areas,
    barriers: [...groups].map(([category, g]) => ({ category, ...g })).sort((a, b) => b.count - a.count),
  };
}

/** Programme day (1 = the day the first plan was approved) that triggers a milestone review, if any. */
export function milestoneFor(day: number | null | undefined): "day7" | "day15" | "day30" | "monthly" | null {
  if (!day || day < 1) return null;
  if (day === 7) return "day7";
  if (day === 15) return "day15";
  if (day === 30) return "day30";
  if (day > 30 && (day - 30) % 30 === 0) return "monthly";
  return null;
}

/** The milestone review that is due on this programme day, allowing `graceDays` of catch-up if a day was missed
 *  (the database refuses a second review for the same milestone, so retrying is safe). */
export function dueMilestone(day: number | null | undefined, graceDays = 2): { trigger: NonNullable<ReturnType<typeof milestoneFor>>; day: number } | null {
  if (!day || day < 1) return null;
  for (let d = day; d >= Math.max(1, day - graceDays); d--) {
    const trigger = milestoneFor(d);
    if (trigger) return { trigger, day: d };
  }
  return null;
}

/** Low adherence: at least 3 "no" in the last 5 days, or under 50% with enough check-ins to judge. */
export function lowAdherence(a: { rated: number; no: number; pct: number | null }): boolean {
  return a.no >= 3 || (a.rated >= 4 && a.pct !== null && a.pct < 50);
}
