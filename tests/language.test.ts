// Which language Saathi replies in: worked out from the client's message (lib/saathi/language.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import { detectLanguage } from "../lib/saathi/language.js";

test("Hindi in English letters gets a Hinglish reply, also with words the old list missed", () => {
  for (const text of [
    "Aam kha sakta hoon?",
    "Aaj match kaun jeeta?",
    "Main theek hun",
    "Kya main aam kha sakti hoon?",
    "Aaj walk nahi hua, dukaan pe bahut rush tha",
    "Mujhe chakkar aa rahe hain",
    "Sugar ab normal aa rahi hai, metformin band kar doon?",
    "Raat ko 3 baje pasine se bheeg kar utha, dil zor se dhadak raha tha",
    "Kal se roz walk karunga",
    "Walk nahi ho paya",
    "aaj lunch mein 2 roti khayi",
  ]) assert.equal(detectLanguage(text, "en"), "hinglish", text); // the words decide, even for someone who signed up in English
});

test("English stays English, also with Indian food words and words like main, par, use or pet", () => {
  for (const text of [
    "I had two rotis for lunch today",
    "I had roti and dal for lunch",
    "Can I use ghee in my dal?",
    "My main meal was at 1 pm",
    "The walk was on par with yesterday",
    "Is papaya ok for me?",
    "Can I eat mango?",
    "Walked 20 minutes, then had chai without sugar",
    "Thanks, I will do it tomorrow",
    "My pet dog walks with me in the evening",
  ]) assert.equal(detectLanguage(text, "en"), "en", text);
});

test("food words alone mean Hinglish only for someone who signed up in Hindi", () => {
  assert.equal(detectLanguage("I had roti and dal for lunch", "hi"), "hinglish");
  assert.equal(detectLanguage("I had roti and dal for lunch", "kn"), "en");
  assert.equal(detectLanguage("I had two rotis for lunch today", "hi"), "en"); // no Hindi word at all
});

test("short messages and empty ones", () => {
  assert.equal(detectLanguage("Namaste"), "hinglish");
  assert.equal(detectLanguage("2 roti"), "hinglish");
  assert.equal(detectLanguage("haan ji"), "hinglish");
  assert.equal(detectLanguage("Ok"), "en");
  assert.equal(detectLanguage("Done", "hi"), "en");
  assert.equal(detectLanguage("   ", "hi"), "hi"); // a photo without a caption: the language they signed up in
});

test("the script decides first: Devanagari is Hindi, Kannada script is Kannada", () => {
  assert.equal(detectLanguage("आज दो रोटी खाई", "en"), "hi");
  assert.equal(detectLanguage("ಇಂದು ಎರಡು ಚಪಾತಿ ತಿಂದೆ", "hi"), "kn");
  assert.equal(detectLanguage("aaj 2 रोटी khayi", "en"), "hi");
});
