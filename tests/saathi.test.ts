// Saathi's fixed decisions (no AI call): consent commands, red flags, pauses, no plan yet.
import { test } from "node:test";
import assert from "node:assert/strict";
import { respond, type Context } from "../lib/saathi/saathi.js";

const base: Context = { name: "Rajendra (TEST)", language: "hi", plan: { x: 1 }, consent: "given", urgent_open: false, history: [] };
const noAI = { responses: { parse: () => { throw new Error("AI must not be called"); } } } as never;

test("STOP withdraws consent and flags for review", async () => {
  const o = await respond(base, { text: "stop" }, noAI);
  assert.equal(o.kind, "stop"); assert.equal(o.effects.consent, "withdrawn"); assert.equal(o.effects.alert?.severity, "review");
});
test("DELETE records a deletion request", async () => {
  const o = await respond(base, { text: "DELETE" }, noAI);
  assert.equal(o.kind, "delete"); assert.equal(o.effects.delete, true);
});
test("START after STOP restarts", async () => {
  const o = await respond({ ...base, consent: "withdrawn" }, { text: "START" }, noAI);
  assert.equal(o.kind, "restart"); assert.equal(o.effects.consent, "given");
});
test("red flag escalates even with no plan and paused messages", async () => {
  const o = await respond({ ...base, plan: null, consent: "withdrawn" }, { text: "शुगर 52 आई है, हाथ कांप रहे हैं" }, noAI);
  assert.equal(o.kind, "urgent"); assert.equal(o.effects.urgent, true); assert.equal(o.effects.alert?.severity, "urgent");
  assert.match(o.reply, /112/);
});
test("paused client gets no coaching", async () => {
  assert.equal((await respond({ ...base, consent: "withdrawn" }, { text: "aaj 2 roti khayi" }, noAI)).kind, "paused");
});
test("open urgent alert pauses coaching", async () => {
  assert.equal((await respond({ ...base, urgent_open: true }, { text: "nashta kar liya" }, noAI)).kind, "urgent_followup");
});
test("no approved plan: fixed waiting reply, never AI", async () => {
  const o = await respond({ ...base, plan: null, language: "kn" }, { text: "ನಮಸ್ಕಾರ" }, noAI);
  assert.equal(o.kind, "waiting"); assert.match(o.reply, /ಯೋಜನೆ/);
});
test("STOP from a Hindi client is answered in Hindi", async () => {
  assert.match((await respond(base, { text: "STOP" }, noAI)).reply, /संदेश/);
});
