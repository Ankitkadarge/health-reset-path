// COPY of ../lib/saathi/language.ts. Do not edit here: edit the original and run npm run sync:planner.
// Which language a client wrote in: Hindi (Devanagari), Kannada (Kannada script),
// Hinglish (Hindi in Latin letters) or English.
export type Lang = "hi" | "kn" | "hinglish" | "en";

const HINGLISH = /\b(namaste|namaskar|ram ram|jai shri krishna|hai|hain|nahi|nahin|kya|kyu|kyun|mein|mai|maine|aaj|kal|khana|khaya|roti|chai|cheeni|kiya|kar|raha|rahi|thik|theek|bhi|aur|toh|ji|haan|accha|acha|subah|shaam|raat|neend|soya|dawai|dawa|chala|chali|ghoomne|sabzi|dal)\b/gi;

export function detectLanguage(text: string, fallback: Lang = "en"): Lang {
  if (!text.trim()) return fallback;
  if (/[\u0C80-\u0CFF]/.test(text)) return "kn";
  if (/[\u0900-\u097F]/.test(text)) return "hi";
  const hits = text.match(HINGLISH)?.length ?? 0;
  const words = text.split(/\s+/).filter(Boolean).length;
  if (hits >= 2 || (words <= 3 && hits >= 1)) return "hinglish";
  return words ? "en" : fallback;
}
