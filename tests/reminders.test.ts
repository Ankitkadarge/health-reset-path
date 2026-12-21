// Saathi's phone reminders: when they go out (never nagging) and what they say.
import { test } from "node:test";
import assert from "node:assert/strict";
import { pickReminder, reminderPayload } from "../lib/saathi/reminders.js";
import { hasBannedWording } from "../lib/planner/checks.js";

test("nothing on a day the client has already opened the app or checked in", () => {
  assert.equal(pickReminder("morning", 0), null);
  assert.equal(pickReminder("evening", 0), null);
});
test("the normal day: a morning note and an evening note", () => {
  assert.equal(pickReminder("morning", 1), "morning");
  assert.equal(pickReminder("evening", 1), "evening");
});
test("after 2 quiet days: one gentle morning note, nothing in the evening", () => {
  assert.equal(pickReminder("morning", 2), "nudge");
  assert.equal(pickReminder("evening", 2), null);
});
test("after 3 or more quiet days Saathi stops; the care team follows up in person", () => {
  for (const d of [3, 4, 10, 365]) {
    assert.equal(pickReminder("morning", d), null);
    assert.equal(pickReminder("evening", d), null);
  }
});
test("on a day they are already here: one evening note only if steps of today's list are left", () => {
  assert.equal(pickReminder("evening", 0, 3), "steps_left");
  assert.equal(pickReminder("evening", 0, 0), null);
  assert.equal(pickReminder("evening", 0, null), null);
  assert.equal(pickReminder("morning", 0, 3), null);
  assert.equal(pickReminder("evening", 1, 3), "evening");
  assert.equal(pickReminder("evening", 2, 3), null);
  assert.equal(pickReminder("evening", 0, 1.5), null);
});
test("odd numbers never send anything", () => {
  for (const d of [-1, 0.5, Number.NaN, Number.POSITIVE_INFINITY]) assert.equal(pickReminder("morning", d), null);
});

test("reminders use the first name, without the (TEST) marker, and open the app in the client's language", () => {
  const p = reminderPayload("morning", "hi", "Rajendra (TEST)");
  assert.equal(p.title, "Saathi");
  assert.match(p.body, /^सुप्रभात, Rajendra जी!/);
  assert.equal(p.url, "/hi/app");
  assert.equal(p.lang, "hi");
  assert.doesNotMatch(p.body, /TEST/);
  assert.equal(reminderPayload("evening", "kn", "Sunita Rao").url, "/kn/app");
  assert.match(reminderPayload("evening", "en", "Sunita Rao").body, /^Sunita, how did today go\?/);
});
test("an unknown language falls back to English; Hinglish clients get English", () => {
  assert.equal(reminderPayload("morning", "hinglish", "Amit").lang, "en");
  assert.equal(reminderPayload("morning", "fr", "Amit").url, "/en/app");
});
test("without a name the words still read well", () => {
  assert.equal(reminderPayload("morning", "en", "").body, "Good morning! Today's list is ready. Tap to see it.");
  assert.equal(reminderPayload("steps_left", "en", "", { done: 0, total: 7 }).body, "Today's list is waiting for you. Tap when you have a minute.");
  assert.equal(reminderPayload("report", "en", "").body, "Your report for today is ready. Tap to see how your day went.");
  assert.equal(reminderPayload("evening", "en", "").body, "How did today go? Tell me in one tap.");
  assert.match(reminderPayload("nudge", "hi", "").body, /^दो दिन से/);
});
test("every reminder in every language is short, kind and free of health details and banned claims", () => {
  for (const lang of ["hi", "en", "kn"]) {
    for (const kind of ["morning", "evening", "nudge", "steps_left", "report", "confirm"] as const) {
      for (const counts of [undefined, { done: 0, total: 9 }, { done: 4, total: 9 }]) {
        const { body, tag } = reminderPayload(kind, lang, "Rajendra (TEST)", counts);
        assert.ok(body.length > 10 && body.length <= 140, `${lang} ${kind} length ${body.length}`);
        assert.equal(hasBannedWording(body), false, `${lang} ${kind}`);
        assert.doesNotMatch(body, /\d{2,3}\s*mg|sugar|diabet|thyroid|insulin|मधुमेह|शुगर|ಮಧುಮೇಹ|ಸಕ್ಕರೆ|medicine|दवा|ಔಷಧ/i, `${lang} ${kind}`);
        assert.equal(tag, "saathi-reminder");
      }
    }
  }
});
test("steps left: the count, kindly, in each language", () => {
  assert.equal(reminderPayload("steps_left", "en", "Rajendra (TEST)", { done: 4, total: 7 }).body, "Rajendra, 4 of 7 steps done today. Well done! Tap to see what's left.");
  assert.match(reminderPayload("steps_left", "hi", "Rajendra", { done: 4, total: 7 }).body, /^Rajendra जी, आज 7 में से 4 कदम पूरे, शाबाश!/);
  assert.match(reminderPayload("steps_left", "kn", "Rajendra", { done: 4, total: 7 }).body, /^Rajendra, ಇಂದು 7 ಹೆಜ್ಜೆಗಳಲ್ಲಿ 4 ಮುಗಿದಿವೆ/);
  assert.match(reminderPayload("steps_left", "en", "Rajendra", { done: 0, total: 7 }).body, /^Rajendra, today's list is waiting for you\./);
});
