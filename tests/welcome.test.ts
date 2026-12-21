// The welcome after joining: the founder's words, with the person's first name, conditions and programme length.
import { test } from "node:test";
import assert from "node:assert/strict";
import { conditionWords, welcomeText } from "../lib/saathi/welcome.js";
import { hasBannedWording } from "../lib/planner/checks.js";

const rajendra = { name: "Rajendra (TEST)", conditions: ["type2_diabetes", "thyroid", "obesity"], months: 6 };

test("English: first name, conditions, months and the three phases", () => {
  const t = welcomeText({ ...rajendra, language: "en" });
  assert.match(t, /^Hello Rajendra,\n\nWelcome to Health Reset Path! We're really happy to have you with us\./);
  assert.match(t, /Taking the first step to manage your diabetes, thyroid and weight is a big deal, and you've already done the hardest part/);
  assert.match(t, /Over the next 6 months, we'll help you understand your health better/);
  assert.match(t, /• \*Phase 1\*: Understand your current health/);
  assert.match(t, /• \*Phase 2\*: Start building healthy routines for food, activity and managing your diabetes, thyroid and weight/);
  assert.match(t, /• \*Phase 3\*: Maintain your progress/);
  assert.match(t, /you're not doing this alone/);
  assert.doesNotMatch(t, /TEST/);
});

test("Hindi and Kannada: the same message in the client's language", () => {
  const hi = welcomeText({ ...rajendra, language: "hi" });
  assert.match(hi, /^नमस्ते Rajendra जी,/);
  assert.match(hi, /डायबिटीज़, थायरॉइड और वज़न/);
  assert.match(hi, /अगले 6 महीनों में/);
  assert.match(hi, /\*पहला चरण\*/);
  const kn = welcomeText({ ...rajendra, language: "kn" });
  assert.match(kn, /^ನಮಸ್ಕಾರ Rajendra,/);
  assert.match(kn, /ಮಧುಮೇಹ, ಥೈರಾಯ್ಡ್ ಮತ್ತು ತೂಕ/);
  assert.match(kn, /ಮುಂದಿನ 6 ತಿಂಗಳಲ್ಲಿ/);
  assert.match(kn, /\*ಹಂತ 3\*/);
});

test("without known conditions or months it still reads well", () => {
  const t = welcomeText({ language: "en", name: "Sunita Rao", conditions: ["other"], months: null });
  assert.match(t, /manage your health is a big deal/);
  assert.match(t, /Over the coming months, we'll help/);
  assert.match(t, /activity and your health/);
  assert.match(welcomeText({ language: "xx", name: "", conditions: [], months: 4 }), /^Hello,\n\n.*\n\nTaking the first step to manage your health[\s\S]*Over the coming months/);
});

test("condition words: one, two, or a list", () => {
  assert.equal(conditionWords(["type2_diabetes"], "en"), "diabetes");
  assert.equal(conditionWords(["type2_diabetes", "high_bp"], "en"), "diabetes and blood pressure");
  assert.equal(conditionWords(["pcos", "pcos", "other"], "hi"), "PCOS");
  assert.equal(conditionWords(null, "kn"), "");
});

test("no cure claims in any language, and it fits in one chat message", () => {
  for (const language of ["en", "hi", "kn"]) {
    const t = welcomeText({ ...rajendra, language, conditions: ["type2_diabetes", "prediabetes", "obesity", "thyroid", "high_bp", "high_cholesterol", "pcos"], months: 12 });
    assert.equal(hasBannedWording(t), false, language);
    assert.ok(t.length < 4096, `${language} ${t.length}`);
  }
});
