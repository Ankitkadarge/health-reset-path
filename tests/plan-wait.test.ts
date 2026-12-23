// While a client who has joined waits for their first plan, the app looks again by itself (web/lib/plan-wait.ts).
// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { nextPlanCheck } from "../web/lib/plan-wait.js";

const waiting = { joined: true, hasPlan: false, optedOut: false, demo: true };
const MIN = 60_000;

test("a demo plan is looked for every 15 seconds, then every minute after 15 minutes", () => {
  assert.equal(nextPlanCheck(waiting, 0), 15_000);
  assert.equal(nextPlanCheck(waiting, 15 * MIN - 1), 15_000);
  assert.equal(nextPlanCheck(waiting, 15 * MIN), MIN);
});

test("a plan a clinician reviews first is looked for every minute", () => {
  assert.equal(nextPlanCheck({ ...waiting, demo: false }, 0), MIN);
});

test("nothing to wait for: no looking", () => {
  assert.equal(nextPlanCheck({ ...waiting, hasPlan: true }, 0), null);
  assert.equal(nextPlanCheck({ ...waiting, joined: false }, 0), null);
  assert.equal(nextPlanCheck({ ...waiting, optedOut: true }, 0), null);
});
