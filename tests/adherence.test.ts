// Adherence arithmetic, milestone days and plan days. No AI, no network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { adherence, dueMilestone, lowAdherence, milestoneFor, type CheckinLite } from "../lib/planner/adherence.js";
import { daysSince, istHour, planDayIndex } from "../lib/planner/day.js";

const now = new Date("2026-12-20T14:30:00Z"); // 20 Dec, 20:00 in India
const at = (hoursAgo: number) => new Date(now.getTime() - hoursAgo * 3_600_000).toISOString();

test("scores yes = 1, partly = 0.5, no = 0 and ignores n/a", () => {
  const c: CheckinLite[] = [
    { at: at(1), type: "meal_photo", on_plan: "yes" },
    { at: at(2), type: "meal_photo", on_plan: "partly" },
    { at: at(3), type: "movement", on_plan: "no", barrier: "work", barrier_detail: "shop busy" },
    { at: at(4), type: "free_text", on_plan: "n/a" },
  ];
  const a = adherence(c, 7, now);
  assert.equal(a.rated, 3);
  assert.equal(a.overall_pct, 50);
  assert.equal(a.by_area.meals.pct, 75);
  assert.equal(a.by_area.movement.pct, 0);
  assert.equal(a.by_area.sleep.pct, null);
  assert.deepEqual(a.barriers, [{ category: "work", count: 1, examples: ["shop busy"] }]);
});

test("only counts check-ins inside the window, and days in India time", () => {
  const c: CheckinLite[] = [
    { at: at(1), type: "sleep", on_plan: "yes" },
    { at: at(15), type: "sleep", on_plan: "yes" },      // 20 Dec, 05:00 India: same day
    { at: at(21), type: "sleep", on_plan: "yes" },      // 19 Dec, 23:00 India: the day before
    { at: at(24 * 9), type: "sleep", on_plan: "no" },   // outside a 7-day window
  ];
  const a = adherence(c, 7, now);
  assert.equal(a.rated, 3);
  assert.equal(a.overall_pct, 100);
  assert.equal(a.days_with_checkin, 2);
});

test("groups barriers, most frequent first, with up to 3 different examples", () => {
  const c: CheckinLite[] = [
    ...["shop busy", "shop busy", "customers at lunch", "stock delivery", "late closing"].map((d, i) => ({ at: at(i + 1), type: "movement", on_plan: "no", barrier: "work", barrier_detail: d })),
    { at: at(8), type: "meal_photo", on_plan: "no", barrier: "social", barrier_detail: "wedding" },
  ];
  const a = adherence(c, 7, now);
  assert.equal(a.barriers[0].category, "work");
  assert.equal(a.barriers[0].count, 5);
  assert.deepEqual(a.barriers[0].examples, ["shop busy", "customers at lunch", "stock delivery"]);
  assert.equal(a.barriers[1].category, "social");
});

test("milestone reviews on day 7, 15, 30 and then every 30 days", () => {
  assert.equal(milestoneFor(7), "day7");
  assert.equal(milestoneFor(15), "day15");
  assert.equal(milestoneFor(30), "day30");
  assert.equal(milestoneFor(60), "monthly");
  assert.equal(milestoneFor(90), "monthly");
  for (const d of [0, 1, 6, 8, 31, 45, 59, 61]) assert.equal(milestoneFor(d), null, `day ${d}`);
  assert.equal(milestoneFor(null), null);
});

test("low adherence: 3 or more misses, or under 50% with enough check-ins", () => {
  assert.equal(lowAdherence({ rated: 3, no: 3, pct: 0 }), true);
  assert.equal(lowAdherence({ rated: 4, no: 1, pct: 40 }), true);
  assert.equal(lowAdherence({ rated: 3, no: 2, pct: 30 }), false); // too few to judge
  assert.equal(lowAdherence({ rated: 10, no: 2, pct: 80 }), false);
  assert.equal(lowAdherence({ rated: 0, no: 0, pct: null }), false);
});

test("plan days count India dates from the approval day and repeat every 7 days", () => {
  const approved = "2026-12-20T04:30:00Z"; // 20 Dec, 10:00 India
  assert.equal(planDayIndex(approved, 7, new Date("2026-12-20T17:00:00Z")), 0); // 20 Dec, 22:30 India
  assert.equal(planDayIndex(approved, 7, new Date("2026-12-20T19:00:00Z")), 1); // 21 Dec, 00:30 India
  assert.equal(planDayIndex(approved, 7, new Date("2026-12-27T05:00:00Z")), 0); // a week later
  assert.equal(planDayIndex(null, 7, now), 0);
  // Approved late at night UTC, which is already the next morning in India.
  assert.equal(daysSince("2026-12-20T20:00:00Z", new Date("2026-12-21T03:00:00Z")), 0);
  assert.equal(istHour(now), 20);
});

test("dueMilestone catches up a missed milestone for two days, then stops", () => {
  assert.deepEqual(dueMilestone(7), { trigger: "day7", day: 7 });
  assert.deepEqual(dueMilestone(9), { trigger: "day7", day: 7 });
  assert.equal(dueMilestone(10), null);
  assert.deepEqual(dueMilestone(61), { trigger: "monthly", day: 60 });
  assert.equal(dueMilestone(5), null);
  assert.equal(dueMilestone(null), null);
});
