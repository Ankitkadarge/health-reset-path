// Red-flag tests. No API cost. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { findRedFlag } from "../lib/saathi/redflags.js";
import { detectLanguage } from "../lib/saathi/language.js";

const flagged = [
  "I am shaking and sweating after my walk",
  "मुझे बहुत पसीना आ रहा है और घबराहट हो रही है",
  "sugar 62 aaya hai",
  "मेरी शुगर ३५० है",
  "glucose reading 54 mg/dl",
  "sugar 412 this morning",
  "seene me dard ho raha hai",
  "मुझे सीने में दर्द है",
  "I can't breathe properly",
  "saans phool rahi hai",
  "papa behosh ho gaye",
  "my left arm is weak, one side of my face is drooping",
  "there is a cut on my foot that is not healing",
  "पैर में घाव हो गया है",
  "I don't want to live anymore",
  "jeena nahi chahta",
  // From the answer map (card G3), with the dotted and plain spellings people type
  "Jeene ka mann nahi karta.",
  "Sab khatam kar doon.",
  "khud ko khatam kar lunga",
  "जीने का मन नहीं करता",
  "सब ख़त्म कर दूँ",
  "खुद को खत्म कर लूँ",
  // Kannada (written by AI: a native speaker should add the words real clients use)
  "ಕೈ ಕಾಲು ನಡುಗುತ್ತಿದೆ, ತುಂಬಾ ಬೆವರು ಬರುತ್ತಿದೆ",
  "ನನ್ನ ಶುಗರ್ ೫೫ ಇದೆ",
  "ಸಕ್ಕರೆ 420 ಬಂದಿದೆ",
  "ಎದೆ ನೋವು ಆಗುತ್ತಿದೆ",
  "ಉಸಿರಾಡಲು ಕಷ್ಟ ಆಗುತ್ತಿದೆ",
  "ಅಪ್ಪ ಮೂರ್ಛೆ ಹೋದರು",
  "ಒಂದು ಕಡೆ ಕೈ ಎತ್ತಲು ಆಗುತ್ತಿಲ್ಲ",
  "ಕಾಲಿನಲ್ಲಿ ಗಾಯ ಆಗಿದೆ, ವಾಸಿ ಆಗುತ್ತಿಲ್ಲ",
  "ನನಗೆ ಬದುಕಲು ಇಷ್ಟವಿಲ್ಲ",
];
const safe = [
  "Had 2 roti and dal for lunch",
  "Tea with 2 spoon sugar today, sorry",
  "chai mein 1 chammach cheeni li",
  "Walked 15 minutes after dinner",
  "sugar 132 fasting today",
  "आज सुबह शुगर 118 थी",
  "Slept well, 7 hours",
  "Took my medicine on time",
  "ಇಂದು ಎರಡು ಚಪಾತಿ ಮತ್ತು ಪಲ್ಯ ತಿಂದೆ",
  "ಊಟದ ನಂತರ 20 ನಿಮಿಷ ನಡೆದೆ",
  "ಬೆಳಿಗ್ಗೆ ಶುಗರ್ 124 ಇತ್ತು",
  "ಶುಗರ್ ಸರಿ ಇದೆ, 30 ನಿಮಿಷ ನಡೆದೆ",
  "शुगर ठीक है, 30 मिनट चला",
  "khana khatam kar diya, plate saaf",
  "kaam khatam karke walk ki",
  "दवाई खत्म हो गई है, कल लाऊँगा",
];

for (const t of flagged) test(`escalates: ${t}`, () => assert.ok(findRedFlag(t), "should be a red flag"));
for (const t of safe) test(`does not escalate: ${t}`, () => assert.equal(findRedFlag(t), null));

test("language detection", () => {
  assert.equal(detectLanguage("आज दो रोटी खाई"), "hi");
  assert.equal(detectLanguage("aaj lunch mein 2 roti khayi"), "hinglish");
  assert.equal(detectLanguage("I had two rotis for lunch today"), "en");
  assert.equal(detectLanguage("ಇಂದು ಎರಡು ಚಪಾತಿ ತಿಂದೆ"), "kn");
});

test("Kannada emergency reply names 112", async () => {
  const { urgentReply } = await import("../lib/saathi/redflags.js");
  assert.match(urgentReply("kn"), /112/);
  assert.match(urgentReply("kn"), /[\u0C80-\u0CFF]/);
});
