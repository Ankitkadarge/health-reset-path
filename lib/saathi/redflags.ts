// Red-flag check. Runs FIRST on every client message, before any AI.
// It is plain word-matching on purpose: fast, free, and it cannot be talked out of escalating.
// It errs on the side of escalating; a coordinator can close a false alarm in seconds.

export type RedFlag = { reason: string; excerpt: string };

const RULES: { reason: string; patterns: RegExp[] }[] = [
  { reason: "Possible low blood sugar symptoms", patterns: [
    /\bshak(y|ing)\b|\btrembl/i, /\bsweat(ing|y)\b/i, /\bconfus(ed|ion)\b/i, /\bsugar (is )?(low|down)\b|\blow sugar\b|\bhypo\b/i,
    /का?ँ?प रह|कांप|काँप|पसीना|घबराहट|शुगर (कम|लो)|चीनी कम हो/,
    /\bkaa?n?p (raha|rahi|rhe)|\bpas(ee|i)na\b|\bghabrahat\b|\bsugar (kam|low) ho/i,
  ]},
  { reason: "Chest pain", patterns: [/chest (pain|tight|pressure)|pain in (my )?chest/i, /सीने में दर्द|छाती में दर्द|सीने में जकड़/, /(seene|sine|chhati|chati|chaati) (me|mein|main) (dard|jakdan)/i] },
  { reason: "Breathlessness", patterns: [/breathless|short(ness)? of breath|can'?t breathe|cannot breathe|difficulty breathing/i, /सांस (फूल|नहीं|लेने में)|साँस (फूल|नहीं|लेने में)/, /saa?ns (phool|ful|nahi|lene me)/i] },
  { reason: "Fainting", patterns: [/\bfaint(ed|ing)?\b|passed out|blacked out|lost consciousness/i, /बेहोश|चक्कर खा कर गिर/, /\bbehosh\b/i] },
  { reason: "Possible stroke (one-sided weakness)", patterns: [/one side|one-sided|face (droop|drooping)|slurred speech|can'?t (move|lift) my (arm|leg)/i, /लकवा|एक तरफ|मुंह टेढ़ा|मुँह टेढ़ा|बोलने में दिक्कत/, /\blakwa\b|ek (taraf|side) (kamzori|kamjori|sunn)|muh tedha/i] },
  { reason: "Foot wound", patterns: [/(foot|feet|toe|heel|sole)\b.{0,25}\b(wound|ulcer|cut|sore|blister|infect)|\b(wound|ulcer|cut|sore|blister)\b.{0,25}\b(foot|feet|toe|heel|sole)/i, /पैर.{0,15}(घाव|ज़ख्म|जख्म|छाला|कट)|(घाव|ज़ख्म|जख्म|छाला).{0,15}पैर/, /(pair|paon|pao|talwe).{0,15}(ghav|ghaav|zakhm|jakhm|chhala|chala|kat gaya)/i] },
  { reason: "Thoughts of self-harm", patterns: [/suicid|kill myself|end (my|it all)|want to die|don'?t want to live|self[- ]harm|hurt myself/i, /आत्महत्या|खुदकुशी|मरना चाहता|मरना चाहती|जीना नहीं चाहता|जीना नहीं चाहती|जान दे/, /khud ?kushi|marna chahta|marna chahti|jeena nahi chahta|jina nahi chahta|jaan de (du|doon)/i] },
];

const GLUCOSE_WORD = /sugar|glucose|reading|mg ?\/ ?dl|शुगर|ग्लूकोज|रीडिंग/i;
const NOT_A_READING = /^\s*(spoons?|tsp|tbsp|teaspoons?|cups?|chammach|चम्मच|कप|roti|रोटी|glass|गिलास|kg|किलो|min|minutes?|मिनट|steps?|days?|दिन|times?|बार|baar)\b/i;

/** Sugar readings below 70 or above 300 mg/dL, written with digits (English or Devanagari). */
function glucoseReading(text: string): number | null {
  if (!GLUCOSE_WORD.test(text)) return null;
  const t = text.replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d)));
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
  if (language === "hi")
    return "यह गंभीर हो सकता है। कृपया अभी अपने डॉक्टर से बात करें या पास के अस्पताल जाएँ। इमरजेंसी में 112 पर कॉल करें।\nअगर शुगर कम लग रही है और आप निगल सकते हैं, तो 15 ग्राम चीनी या ग्लूकोज़ लें।\nहमारी टीम को अभी सूचना दे दी गई है और वह आपसे संपर्क करेगी।";
  if (language === "hinglish")
    return "Yeh serious ho sakta hai. Please abhi apne doctor se baat karein ya paas ke hospital jaayein. Emergency mein 112 call karein.\nAgar sugar low lag rahi hai aur aap nigal sakte hain, toh 15 gram cheeni ya glucose lein.\nHumari team ko abhi bata saathi gaya hai, woh aapse contact karegi.";
  return "This could be serious. Please contact your doctor now or go to the nearest hospital. In an emergency, call 112.\nIf your sugar feels low and you can swallow safely, take 15 g of sugar or glucose.\nOur team has been alerted and will contact you.";
}
