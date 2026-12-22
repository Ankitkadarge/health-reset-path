// COPY of ../lib/saathi/language.ts. Do not edit here: edit the original and run npm run sync:planner.
// Which language a client wrote in: Hindi (Devanagari), Kannada (Kannada script),
// Hinglish (Hindi in Latin letters) or English.
export type Lang = "hi" | "kn" | "hinglish" | "en";

// Hinglish is told apart from English by its words, of two kinds:
// - Hindi words: grammar words, question words, verbs and time words (hai, nahi, kya, sakta, hoon, kaun, kha, aaj).
//   They are not English words, so they show the person is writing Hindi.
// - Shared words: greetings, family and food words that people also use in Indian English ("I had roti and dal").
//   They count towards Hinglish only next to a Hindi word, in a short message, or from someone who signed up in Hindi.
// Hindi words that are also English words are left out on purpose: main, par, use, pet, the, to, do, hum, tum, jab, mile.
const HINDI_WORDS = [
  // is, was, will be
  "hai", "hain", "hu", "hoon", "hun", "ho", "hota", "hoti", "hote", "hoga", "hogi", "hoge", "honge", "tha", "thi", "thay", "hua", "hui",
  // no, questions
  "nahi", "nahin", "nhi", "kya", "kyu", "kyun", "kyon", "kaun", "kaunsa", "kaunsi", "kab", "kaise", "kaisa", "kaisi", "kahan", "kidhar", "kitna", "kitni", "kitne",
  // I, you, he, she, this, that
  "mein", "mai", "maine", "mujhe", "mujhko", "mera", "meri", "mere", "humne", "hamne", "hamara", "hamari", "humara", "humari", "hume", "humein", "hamein",
  "aap", "aapka", "aapki", "aapke", "aapko", "apna", "apni", "apne", "tumhara", "tumhari", "unka", "unki", "unke", "unko", "uska", "uski", "uske", "usko",
  "isko", "ise", "isse", "usse", "yeh", "ye", "woh", "wo", "voh", "yahan", "wahan",
  // small linking words
  "se", "ka", "ki", "ke", "ko", "ne", "pe", "bhi", "aur", "toh", "lekin", "magar", "agar", "phir", "abhi", "sirf", "bas",
  "bahut", "bohot", "bahot", "thoda", "thodi", "thode", "zyada", "jyada", "kam", "kuch", "kuchh", "koi", "sab", "sabhi", "har", "wala", "wali", "wale",
  "haan", "accha", "acha", "achha", "theek", "thik", "sahi",
  // when
  "aaj", "kal", "parson", "roz", "rozana", "subah", "shaam", "raat", "dopahar", "baje", "ghante", "ghanta",
  // doing, going, eating, drinking, sleeping
  "kar", "kr", "karna", "karo", "karu", "karun", "karunga", "karungi", "karenge", "karte", "karta", "karti", "karke", "kiya", "kiye",
  "raha", "rahi", "rahe", "rha", "rhi", "gaya", "gayi", "gaye", "gya", "gyi", "liya", "liye", "lena", "diye", "dena", "doon",
  "sakta", "sakti", "sakte", "skta", "skti", "paya", "payi", "paye", "mila", "mili", "laga", "lagi", "lage", "lagta", "lagti",
  "kha", "khaa", "khau", "khaun", "khana", "khaana", "khaya", "khayi", "khaye", "khake", "khaake", "khane",
  "peena", "piya", "piyi", "piye", "chal", "chala", "chali", "chale", "chalna", "chalta", "chalti", "chalte", "ghoom", "ghoomne", "ghumne", "ghuma",
  "soya", "soyi", "sona", "neend", "utha", "uthi", "uthna", "aa", "aaya", "aayi", "aaye", "aata", "aati", "aate", "jaa", "jana", "jaana", "jata", "jati", "jate",
  "batao", "bataiye", "bataye", "batayein", "bataya", "batana", "pata", "samajh", "samjha", "chahiye", "chahie", "chahta", "chahti",
  "dekha", "dekhi", "bola", "boli", "bolo", "jeet", "jeeta", "jeeti", "jeete", "haar", "haara", "haari",
  // body, health, home, work
  "dawai", "dawa", "dawaai", "goli", "dil", "dard", "chakkar", "pasina", "pasine", "bukhar", "kamzori", "thakan", "thaka", "thaki",
  "bhookh", "bhook", "pyaas", "khaali", "khali", "doodh", "tabiyat", "tabeeyat", "sehat", "mann", "ghar", "dukaan", "dukan", "kaam",
  "shuru", "khatam", "dhanyavaad", "dhanyawad", "shukriya",
];
const SHARED_WORDS = [
  "namaste", "namaskar", "ram ram", "jai shri krishna", "ji", "bhai", "didi", "beti", "maa", "shaadi",
  "roti", "chapati", "phulka", "paratha", "parantha", "puri", "poori", "chai", "cheeni", "chini", "dal", "daal", "sabzi", "sabji", "chawal",
  "dahi", "lassi", "paneer", "ghee", "namkeen", "mithai", "halwa", "laddoo", "ladoo", "samosa", "pakora", "pakode", "jalebi", "kachori",
  "poha", "upma", "idli", "dosa", "khichdi", "rajma", "chole", "chana", "aloo", "gobhi", "bhindi", "palak", "besan", "chilla", "atta",
  "bajra", "jowar", "ragi", "aam", "kela", "santra", "pani", "paani", "nimbu", "jeera",
];
const wordsIn = (words: string[]) => new RegExp(`\\b(?:${words.join("|")})\\b`, "gi");
const HINDI = wordsIn(HINDI_WORDS);
const SHARED = wordsIn(SHARED_WORDS);

/** `fallback`: the language they signed up in. It is the answer for an empty message (a photo without a caption),
 *  and it decides whether shared words alone ("roti", "dal") mean Hinglish. */
export function detectLanguage(text: string, fallback: Lang = "en"): Lang {
  if (!text.trim()) return fallback;
  if (/[\u0C80-\u0CFF]/.test(text)) return "kn";
  if (/[\u0900-\u097F]/.test(text)) return "hi";
  const hindi = text.match(HINDI)?.length ?? 0;
  const hits = hindi + (text.match(SHARED)?.length ?? 0);
  const words = text.split(/\s+/).filter(Boolean).length;
  if (hits >= 2 && (hindi >= 1 || fallback === "hi")) return "hinglish";
  if (words <= 3 && hits >= 1) return "hinglish";
  return words ? "en" : fallback;
}
