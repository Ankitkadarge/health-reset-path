// Landing page text (web/lib/landing-i18n.ts). No API cost. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { DAY_DONE, DAY_TOTAL, LANDING } from "../web/lib/landing-i18n.js";
import { DICTS } from "../web/lib/i18n.js";
import { findRedFlag } from "../lib/saathi/redflags.js";
import { hasBannedWording } from "../lib/planner/checks.js";

const LANGS = ["en", "hi", "kn"] as const;

function allText(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(allText);
  if (value && typeof value === "object") return Object.values(value).flatMap(allText);
  return [];
}

test("the warning-sign example really sets off Saathi's red-flag check, in every language", () => {
  for (const l of LANGS) assert.ok(findRedFlag(LANDING[l].alarm.me), `${l}: "${LANDING[l].alarm.me}" is not flagged`);
});

test("nothing in the example day sets off a red flag by mistake", () => {
  for (const l of LANGS)
    for (const s of LANDING[l].day.stops)
      for (const m of s.msgs) if (m.from === "me") assert.equal(findRedFlag(m.text), null, `${l}: "${m.text}"`);
});

test("every language has the whole example day, with today's ring counts", () => {
  assert.equal(DAY_DONE.length, 5);
  for (const l of LANGS) {
    const d = LANDING[l].day;
    assert.equal(d.stops.length, 5, l);
    for (const s of d.stops) {
      assert.ok(s.time && s.title && s.care, `${l}: a moment is missing its time, name or care line`);
      assert.ok(s.msgs.length > 0, `${l}: "${s.title}" has no messages`);
    }
    assert.ok(d.ringCount.includes("{done}") && d.ringCount.includes("{total}"), `${l}: ringCount needs {done} and {total}`);
    // Saathi's evening and report messages say the same counts as the ring.
    assert.ok(d.stops[3].msgs.some((m) => m.from === "saathi" && m.text.includes(String(DAY_DONE[3])) && m.text.includes(String(DAY_TOTAL))), `${l}: evening count`);
    assert.ok(d.stops[4].msgs.some((m) => m.from === "saathi" && m.text.includes(String(DAY_DONE[4])) && m.text.includes(String(DAY_TOTAL))), `${l}: report count`);
  }
});

test("the plan example shows one change by the clinician", () => {
  for (const l of LANGS) assert.equal(LANDING[l].approve.rows.filter((r) => r.approved).length, 1, l);
});

test("no landing text uses wording the programme never uses (cure, guaranteed, reverse diabetes...)", () => {
  for (const l of LANGS)
    for (const t of [...allText(LANDING[l]), ...allText(DICTS[l])]) assert.equal(hasBannedWording(t), false, `${l}: "${t.slice(0, 80)}"`);
});

test("Saathi never names a medicine or a dose in the example day", () => {
  const MEDICINE = /metformin|glimepiride|levothyroxine|insulin|\d+\s?(mg|mcg)\b/i;
  for (const l of LANGS) for (const t of allText(LANDING[l].day)) assert.equal(MEDICINE.test(t), false, `${l}: "${t}"`);
});
