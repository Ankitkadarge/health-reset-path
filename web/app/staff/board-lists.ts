// Today's list for each client on the care team's Today board: their latest approved plan and today's ticks,
// read with the staff login (row-level security lets staff read both), then counted with the same code as the
// client's own Today tab (lib/saathi/checklist.ts), so both show the same "3 of 9".
import { supabaseBrowser } from "@/lib/supabase-browser";
import { daysSince, istDate } from "@/lib/planner/day";
import { boardSummary, dayItems, type BoardSummary, type Tick } from "@/lib/saathi/checklist";

type PlanRow = { id: string; signup_id: string; version: number; approved_at: string };

const groupsOf = <T,>(list: T[], size: number) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));

/** Each client's list today, by sign-up id. null when the plans or ticks could not be read. */
export async function loadBoardLists(signupIds: string[], now: Date = new Date()): Promise<Record<string, BoardSummary> | null> {
  if (!signupIds.length) return {};
  const sb = supabaseBrowser();
  const day = istDate(now);
  const groups = groupsOf(signupIds, 100);
  const [plans, ticks] = await Promise.all([
    Promise.all(groups.map((g) => sb.from("plans").select("id, signup_id, version, approved_at").eq("status", "approved").in("signup_id", g))),
    Promise.all(groups.map((g) => sb.from("day_ticks").select("signup_id, item, status").eq("day", day).in("signup_id", g))),
  ]);
  if ([...plans, ...ticks].some((r) => r.error)) return null;

  // The latest approved version gives today's steps; the first approval is day 1 of the programme (the walk's week).
  const latest = new Map<string, PlanRow>();
  const first = new Map<string, string>();
  for (const r of plans.flatMap((p) => (p.data as PlanRow[] | null) ?? [])) {
    const l = latest.get(r.signup_id);
    if (!l || r.version > l.version) latest.set(r.signup_id, r);
    const f = first.get(r.signup_id);
    if (!f || Date.parse(r.approved_at) < Date.parse(f)) first.set(r.signup_id, r.approved_at);
  }
  // Only the latest version's plan itself, a few at a time.
  const full = await Promise.all(groupsOf([...latest.values()].map((r) => r.id), 50).map((g) => sb.from("plans").select("id, plan").in("id", g)));
  if (full.some((r) => r.error)) return null;
  const planById = new Map(full.flatMap((r) => (r.data as { id: string; plan: unknown }[] | null) ?? []).map((p) => [p.id, p.plan]));

  const ticksBy = new Map<string, Tick[]>();
  for (const t of ticks.flatMap((r) => (r.data as (Tick & { signup_id: string })[] | null) ?? [])) {
    ticksBy.set(t.signup_id, [...(ticksBy.get(t.signup_id) ?? []), { item: t.item, status: t.status }]);
  }

  const out: Record<string, BoardSummary> = {};
  for (const [id, row] of latest) {
    const start = first.get(id);
    const items = dayItems(planById.get(row.id), { programmeDay: start ? daysSince(start, now) + 1 : null, approvedAt: row.approved_at, now });
    if (items.length) out[id] = boardSummary(items, ticksBy.get(id));
  }
  return out;
}
