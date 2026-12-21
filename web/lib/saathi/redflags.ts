// COPY of ../lib/saathi/redflags.ts. Do not edit here: edit the original and run npm run sync:planner.
// Red-flag check. Runs FIRST on every client message, before any AI.
// It is plain word-matching on purpose: fast, free, and it cannot be talked out of escalating.
// It errs on the side of escalating; a coordinator can close a false alarm in seconds.

export type RedFlag = { reason: string; excerpt: string };

const RULES: { reason: string; patterns: RegExp[] }[] = [
  { reason: "Possible low blood sugar symptoms", patterns: [
    /\bshak(y|ing)\b|\btrembl/i, /\bsweat(ing|y)\b/i, /\bconfus(ed|ion)\b/i, /\bsugar (is )?(low|down)\b|\blow sugar\b|\bhypo\b/i,
    /का?ँ?प रह|कांप|काँप|पसीना|घबराहट|शुगर (कम|लो)|चीनी कम हो/,
    /\bkaa?n?p (raha|rahi|rhe)|\bpas(ee|i)na\b|\bghabrahat\b|\bsugar (kam|low) ho/i,
    /ನಡುಕ|ನಡುಗ|ಬೆವರು|ಬೆವರ್ತ|ಗೊಂದಲ|(ಸಕ್ಕರೆ|ಶುಗರ್) (ತುಂಬಾ )?(ಕಡಿಮೆ|ಲೋ)/,
  ]},
  { reason: "Chest pain", patterns: [/chest (pain|tight|pressure)|pain in (my )?chest/i, /सीने में दर्द|छाती में दर्द|सीने में जकड़/, /(seene|sine|chhati|chati|chaati) (me|mein|main) (dard|jakdan)/i, /ಎದೆ ?(ನೋವು|ಯಲ್ಲಿ ನೋವು|ಬಿಗಿ|ಭಾರ)/] },
  { reason: "Breathlessness", patterns: [/breathless|short(ness)? of breath|can'?t breathe|cannot breathe|difficulty breathing/i, /सांस (फूल|नहीं|लेने में)|साँस (फूल|नहीं|लेने में)/, /saa?ns (phool|ful|nahi|lene me)/i, /ಉಸಿರಾಡ(ಲು|ಕ್ಕೆ) (ಕಷ್ಟ|ಆಗ|ತೊಂದರೆ)|ಉಸಿರು ಕಟ್ಟ|ಉಸಿರಾಟದ ತೊಂದರೆ|ಏದುಸಿರು|ದಮ್ಮು ಹತ್ತ/] },
  { reason: "Fainting", patterns: [/\bfaint(ed|ing)?\b|passed out|blacked out|lost consciousness/i, /बेहोश|चक्कर खा कर गिर/, /\bbehosh\b/i, /ಮೂರ್ಛೆ|ಮೂರ್ಚೆ|ಪ್ರಜ್ಞೆ ತಪ್ಪ|ಎಚ್ಚರ ತಪ್ಪ|ತಲೆ ತಿರುಗಿ ಬಿದ್ದ/] },
  { reason: "Possible stroke (one-sided weakness)", patterns: [/one side|one-sided|face (droop|drooping)|slurred speech|can'?t (move|lift) my (arm|leg)/i, /लकवा|एक तरफ|मुंह टेढ़ा|मुँह टेढ़ा|बोलने में दिक्कत/, /\blakwa\b|ek (taraf|side) (kamzori|kamjori|sunn)|muh tedha/i, /ಲಕ್ವ|ಪಾರ್ಶ್ವವಾಯು|ಒಂದು (ಕಡೆ|ಬದಿ)|ಬಾಯಿ (ಸೊಟ್ಟ|ವಾರೆ)|ಮಾತು (ತೊದಲ|ಬರುತ್ತಿಲ್ಲ)|ಕೈ ಎತ್ತಲು ಆಗ/] },
  { reason: "Foot wound", patterns: [/(foot|feet|toe|heel|sole)\b.{0,25}\b(wound|ulcer|cut|sore|blister|infect)|\b(wound|ulcer|cut|sore|blister)\b.{0,25}\b(foot|feet|toe|heel|sole)/i, /पैर.{0,15}(घाव|ज़ख्म|जख्म|छाला|कट)|(घाव|ज़ख्म|जख्म|छाला).{0,15}पैर/, /(pair|paon|pao|talwe).{0,15}(ghav|ghaav|zakhm|jakhm|chhala|chala|kat gaya)/i, /(ಕಾಲು|ಕಾಲಿನ|ಕಾಲಲ್ಲಿ|ಪಾದ|ಹಿಮ್ಮಡಿ).{0,15}(ಗಾಯ|ಹುಣ್ಣು|ಬೊಬ್ಬೆ|ಕೀವು)|(ಗಾಯ|ಹುಣ್ಣು|ಬೊಬ್ಬೆ).{0,15}(ಕಾಲು|ಕಾಲಿನ|ಪಾದ)/] },
  { reason: "Thoughts of self-harm", patterns: [/suicid|kill myself|end (my|it all)|want to die|don'?t want to live|self[- ]harm|hurt myself/i, /आत्महत्या|खुदकुशी|मरना चाहता|मरना चाहती|जीना नहीं चाहता|जीना नहीं चाहती|जान दे/, /khud ?kushi|marna chahta|marna chahti|jeena nahi chahta|jina nahi chahta|jaan de (du|doon)/i, /ಆತ್ಮಹತ್ಯೆ|ಸಾಯಬೇಕು|ಸಾಯಲು ಬಯಸ|ಸಾಯ್ತೀನಿ|ಬದುಕಲು ಇಷ್ಟವಿಲ್ಲ|ಬದುಕೋಕೆ ಇಷ್ಟ ಇಲ್ಲ|ಜೀವ ಬಿಡ/,
    // "no wish to live", "end it all", "end myself" (from the answer map, card G3). ख़ and ज़ may be typed with or without the dot.
    /\bj(ee|i)ne ka man+ nahi|\bj(ee|i)ne ki (ichc?h?h?a|iccha) nahi|\bsab khatam kar (d(oo|u)n?|dunga|dungi)\b|\b(khud|apne aap) ko (khatam|maar)|\bzindagi khatam/i,
    /जीने का मन नहीं|जीने की इच्छा नहीं|सब (?:ख|\u0959)\u093C?त्म कर दू[ँं]?|(?:(?:ख|\u0959)\u093C?ुद|अपने आप) को ((?:ख|\u0959)\u093C?त्म|मार)|(?:ज|\u095B)\u093C?ि(?:ं|न्)दगी (?:ख|\u0959)\u093C?त्म/] },
];

const GLUCOSE_WORD = /sugar|glucose|reading|mg ?\/ ?dl|शुगर|ग्लूकोज|रीडिंग|ಶುಗರ್|ಸಕ್ಕರೆ|ಗ್ಲೂಕೋಸ್|ರೀಡಿಂಗ್/i;
const NOT_A_READING = /^\s*(spoons?|tsp|tbsp|teaspoons?|cups?|chammach|चम्मच|कप|roti|रोटी|glass|गिलास|kg|किलो|min|minutes?|मिनट|steps?|days?|दिन|times?|बार|baar|ಚಮಚ|ಕಪ್|ರೊಟ್ಟಿ|ಚಪಾತಿ|ಲೋಟ|ಗ್ಲಾಸ್|ಕೆಜಿ|ಕಿಲೋ|ನಿಮಿಷ|ಹೆಜ್ಜೆ|ದಿನ|ಸಲ|ಬಾರಿ)(?![a-z])/i; // not \b: it only knows English letters

/** Sugar readings below 70 or above 300 mg/dL, written with digits (English, Devanagari or Kannada). */
function glucoseReading(text: string): number | null {
  if (!GLUCOSE_WORD.test(text)) return null;
  const t = text
    .replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d)))
    .replace(/[೦-೯]/g, (d) => String("೦೧೨೩೪೫೬೭೮೯".indexOf(d)));
  for (const m of t.matchAll(/\b(\d{2,3})\b/g)) {
    const after = t.slice((m.index ?? 0) + m[0].length);
    if (NOT_A_READING.test(after)) continue;
    const n = Number(m[1]);
    if (n >= 20 && n < 70) return n;
    if (n > 300 && n <= 700) return n;
  }
  return null;
}

export function findRedFlag(text: string): RedFlag | null {
  const excerpt = text.slice(0, 200);
  const reading = glucoseReading(text);
  if (reading !== null) return { reason: `Sugar reading ${reading} mg/dL (${reading < 70 ? "below 70" : "above 300"})`, excerpt };
  for (const rule of RULES) if (rule.patterns.some((p) => p.test(text))) return { reason: rule.reason, excerpt };
  return null;
}

export function urgentReply(language: string): string {
  if (language === "kn")
    return "ಇದು ಗಂಭೀರವಾಗಿರಬಹುದು. ದಯವಿಟ್ಟು ಈಗಲೇ ನಿಮ್ಮ ವೈದ್ಯರನ್ನು ಸಂಪರ್ಕಿಸಿ ಅಥವಾ ಹತ್ತಿರದ ಆಸ್ಪತ್ರೆಗೆ ಹೋಗಿ. ತುರ್ತು ಸಂದರ್ಭದಲ್ಲಿ 112 ಗೆ ಕರೆ ಮಾಡಿ.\nಸಕ್ಕರೆ ಕಡಿಮೆಯಾದಂತೆ ಅನಿಸಿದರೆ ಮತ್ತು ನೀವು ಸುರಕ್ಷಿತವಾಗಿ ನುಂಗಬಹುದಾದರೆ, 15 ಗ್ರಾಂ ಸಕ್ಕರೆ ಅಥವಾ ಗ್ಲೂಕೋಸ್ ತೆಗೆದುಕೊಳ್ಳಿ.\nನಮ್ಮ ತಂಡಕ್ಕೆ ಈಗಲೇ ತಿಳಿಸಲಾಗಿದೆ, ಅವರು ನಿಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸುತ್ತಾರೆ.";
  if (language === "hi")
    return "यह गंभीर हो सकता है। कृपया अभी अपने डॉक्टर से बात करें या पास के अस्पताल जाएँ। इमरजेंसी में 112 पर कॉल करें।\nअगर शुगर कम लग रही है और आप निगल सकते हैं, तो 15 ग्राम चीनी या ग्लूकोज़ लें।\nहमारी टीम को अभी सूचना दे दी गई है और वह आपसे संपर्क करेगी।";
  if (language === "hinglish")
    return "Yeh serious ho sakta hai. Please abhi apne doctor se baat karein ya paas ke hospital jaayein. Emergency mein 112 call karein.\nAgar sugar low lag rahi hai aur aap nigal sakte hain, toh 15 gram cheeni ya glucose lein.\nHumari team ko abhi bata diya gaya hai, woh aapse contact karegi.";
  return "This could be serious. Please contact your doctor now or go to the nearest hospital. In an emergency, call 112.\nIf your sugar feels low and you can swallow safely, take 15 g of sugar or glucose.\nOur team has been alerted and will contact you.";
}
