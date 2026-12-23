// While a client who has joined waits for their first plan, the app looks again by itself, so the plan and Saathi's
// greeting appear without closing and opening the app. The plan is drafted in the background after "Send my answers"
// (web/app/[lang]/start/actions.ts): a demo plan reaches the client within minutes, a reviewed one usually within a
// day. Used by web/app/[lang]/app/ClientHome.tsx; tested in tests/plan-wait.test.ts.

export type Waiting = { joined: boolean; hasPlan: boolean; optedOut: boolean; demo: boolean };

/** How long until the app looks again, in ms, or null when there is nothing to wait for. A demo plan is looked for
 *  often at first; after 15 minutes (the AI may have failed, and the care team then makes the plan) once a minute. */
export function nextPlanCheck(w: Waiting, waitedMs: number): number | null {
  if (!w.joined || w.hasPlan || w.optedOut) return null;
  return w.demo && waitedMs < 15 * 60_000 ? 15_000 : 60_000;
}
