// What the join form starts with (web/lib/start-draft.ts): the programme just picked on the landing page wins,
// "Language for Saathi" follows the page unless the person chose it, and every other kept answer stays.
// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyAnswers } from "../web/lib/enrol-schema.js";
import { startingAnswers, type KeptStart } from "../web/lib/start-draft.js";

// Someone who filled in step 2 in English with 3 months, then left the form.
const kept = (over: Partial<KeptStart> = {}): KeptStart => ({
  a: { ...emptyAnswers("en", "3"), name: "Rajendra (TEST)", phone: "+919800000000", age: "55", sex: "male", conditions: ["diabetes"], consent: true },
  step: "about",
  ...over,
});

test("bug 1: tap 3 months, go back, tap 12: step 2 shows 12 (the latest tap wins)", () => {
  const { a } = startingAnswers("en", kept(), "12");
  assert.equal(a.programme_months, "12");
});

test("bug 1: no programme in the address keeps the one already chosen; a made-up one is ignored", () => {
  assert.equal(startingAnswers("en", kept(), null).a.programme_months, "3");
  assert.equal(startingAnswers("en", kept(), "99").a.programme_months, "3");
  assert.equal(startingAnswers("en", null, "12").a.programme_months, "12"); // first visit
});

test("bug 2: switching the page from English to Hindi moves Language for Saathi to Hindi", () => {
  const { a, langChosen } = startingAnswers("hi", kept(), null);
  assert.equal(a.language, "hi");
  assert.equal(langChosen, false);
});

test("bug 2: a language the person picked themselves stays, whatever the page language", () => {
  const { a, langChosen } = startingAnswers("hi", kept({ langChosen: true }), null);
  assert.equal(a.language, "en");
  assert.equal(langChosen, true);
});

test("all other kept answers stay when either fix applies", () => {
  const { a } = startingAnswers("hi", kept(), "12");
  assert.equal(a.name, "Rajendra (TEST)");
  assert.equal(a.phone, "+919800000000");
  assert.equal(a.age, "55");
  assert.equal(a.sex, "male");
  assert.deepEqual(a.conditions, ["diabetes"]);
  assert.equal(a.consent, true);
});

test("bug 3: en, to Hindi, back to English, pick Kannada, to Hindi again: Saathi stays Kannada", () => {
  // Each language's page reads what the browser kept when it comes on screen (see StartWizard's restore step).
  let store: KeptStart | null = null;
  const open = (page: "en" | "hi" | "kn") => {
    const s = startingAnswers(page, store, null);
    store = { a: s.a, step: "about", langChosen: s.langChosen };
    return s;
  };
  assert.equal(open("en").a.language, "en");
  assert.equal(open("hi").a.language, "hi"); // not picked yet: follows the page
  const back = open("en");
  assert.equal(back.a.language, "en");
  store = { a: { ...back.a, language: "kn", name: "Rajendra (TEST)" }, step: "about", langChosen: true }; // picks Kannada
  const again = open("hi");
  assert.equal(again.a.language, "kn");
  assert.equal(again.langChosen, true);
  assert.equal(again.a.name, "Rajendra (TEST)");
});
