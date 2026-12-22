// Time limits for what the client app waits on before a send gets its answer (web/lib/time-limit.ts): an answer in
// time passes through, a wait that never finishes becomes a TimedOut error naming the wait, and any other error passes
// through as it is, so the app still tells "the page is an older version" from "no answer in time".
// The restart that follows a TimedOut error is tested in a browser (see PROGRESS.md).
// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { LIMIT, TimedOut, isTimedOut, withTimeLimit } from "../web/lib/time-limit.js";

const never = () => new Promise<string>(() => {}); // like a sign-in renewal whose answer was lost

test("an answer in time passes through", async () => {
  assert.equal(await withTimeLimit(Promise.resolve("token"), 1000, "signin"), "token");
});

test("a wait that never finishes becomes a TimedOut error that names the wait", async () => {
  await assert.rejects(withTimeLimit(never(), 20, "signin"), (err) => isTimedOut(err) && err.wait === "signin");
  await assert.rejects(withTimeLimit(never(), 20, "request"), (err) => err instanceof TimedOut && err.wait === "request");
});

test("an answer that comes after the limit is ignored", async () => {
  const late = new Promise<string>((ok) => setTimeout(() => ok("late"), 80));
  await assert.rejects(withTimeLimit(late, 20, "request"), isTimedOut);
});

test("an error in time passes through as it is, not as a TimedOut", async () => {
  const notFound = new Error("Server Action was not found on the server");
  await assert.rejects(withTimeLimit(Promise.reject(notFound), 1000, "request"), (err) => err === notFound && !isTimedOut(err));
});

test("other errors are not taken for a TimedOut", () => {
  assert.equal(isTimedOut(new Error("no answer in time: signin")), false);
  assert.equal(isTimedOut("signin"), false);
  assert.equal(isTimedOut(null), false);
});

test("the limits: sign-in in seconds, then the server, with the most time for Saathi's reply", () => {
  assert.ok(LIMIT.signin >= 10_000 && LIMIT.signin <= 30_000);
  assert.ok(LIMIT.action >= LIMIT.signin);
  assert.ok(LIMIT.reply > LIMIT.action);
});
