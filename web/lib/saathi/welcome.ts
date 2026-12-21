// COPY of ../lib/saathi/welcome.ts. Do not edit here: edit the original and run npm run sync:planner.
// Saathi's welcome, sent once, when someone finishes joining. The founder's own words, filled in with the
// person's first name, their conditions and the programme length, in their language. No AI.
// Hindi and Kannada were written by AI: a native speaker must check them before real clients get them.
import { firstName } from "./saathi";

export type WelcomeLang = "en" | "hi" | "kn";

// Short everyday words for each condition the joining form offers ("other" is left out: its words are the person's own).
const WORDS: Record<WelcomeLang, Record<string, string>> = {
  en: { type2_diabetes: "diabetes", prediabetes: "blood sugar", obesity: "weight", thyroid: "thyroid", high_bp: "blood pressure", high_cholesterol: "cholesterol", pcos: "PCOS" },
  hi: { type2_diabetes: "डायबिटीज़", prediabetes: "ब्लड शुगर", obesity: "वज़न", thyroid: "थायरॉइड", high_bp: "ब्लड प्रेशर", high_cholesterol: "कोलेस्ट्रॉल", pcos: "PCOS" },
  kn: { type2_diabetes: "ಮಧುಮೇಹ", prediabetes: "ರಕ್ತದ ಸಕ್ಕರೆ", obesity: "ತೂಕ", thyroid: "ಥೈರಾಯ್ಡ್", high_bp: "ರಕ್ತದೊತ್ತಡ", high_cholesterol: "ಕೊಲೆಸ್ಟ್ರಾಲ್", pcos: "PCOS" },
};
const AND: Record<WelcomeLang, string> = { en: "and", hi: "और", kn: "ಮತ್ತು" };

/** "diabetes, thyroid and weight" in the client's language; empty when none of the form's conditions were picked. */
export function conditionWords(codes: readonly string[] | null | undefined, lang: WelcomeLang): string {
  const words = [...new Set((codes ?? []).map((c) => WORDS[lang][c]).filter(Boolean))];
  if (words.length <= 1) return words[0] ?? "";
  return `${words.slice(0, -1).join(", ")} ${AND[lang]} ${words[words.length - 1]}`;
}

export const welcomeLang = (l: string | null | undefined): WelcomeLang => (l === "hi" || l === "kn" ? l : "en");

/** The welcome text. *Stars* mark bold words, as in a WhatsApp message; the app shows them in bold. */
export function welcomeText(o: { language: string | null | undefined; name: string; conditions?: readonly string[] | null; months?: number | null }): string {
  const lang = welcomeLang(o.language);
  const name = firstName(o.name ?? "").trim();
  const c = conditionWords(o.conditions, lang);
  const months = o.months && [3, 6, 12].includes(o.months) ? o.months : null;

  if (lang === "hi") return [
    `नमस्ते${name ? ` ${name} जी` : ""},`,
    "Health Reset Path में आपका स्वागत है! आपके हमारे साथ जुड़ने से हमें सच में बहुत ख़ुशी है।",
    `${c ? `${c} को` : "अपनी सेहत को"} संभालने की ओर पहला कदम उठाना बड़ी बात है, और शुरुआत करके आपने सबसे मुश्किल काम कर लिया है।`,
    `${months ? `अगले ${months} महीनों में` : "आने वाले महीनों में"} हम आपकी सेहत को बेहतर समझने और आसान, अच्छी आदतें बनाने में आपकी मदद करेंगे, और पूरे सफ़र में आपका साथ देंगे। कोई सख़्त दबाव नहीं, कोई उलझन नहीं, बस छोटे-छोटे कदम जो आपकी रोज़ की ज़िंदगी में आसानी से फ़िट हों।`,
    [
      "आगे क्या होगा:",
      "• *पहला चरण*: अपनी अभी की सेहत को समझना और प्रोग्राम में सहज होना",
      `• *दूसरा चरण*: खाने और चलने-फिरने की अच्छी आदतें शुरू करना, ताकि ${c || "सेहत"} बेहतर ढंग से संभल सके`,
      "• *तीसरा चरण*: अपनी प्रगति बनाए रखना और इन आदतों को अपनी जीवनशैली का हिस्सा बनाना",
    ].join("\n"),
    "और याद रखिए, आप अकेले नहीं हैं। हमारी टीम पूरे सफ़र में आपके साथ रहेगी: राह दिखाने, साथ देने और जब भी ज़रूरत हो, आपके सवालों के जवाब देने के लिए।",
    "आपकी सेहत के इस सफ़र का हिस्सा बनकर हम बहुत उत्साहित हैं।",
  ].join("\n\n");

  if (lang === "kn") return [
    `ನಮಸ್ಕಾರ${name ? ` ${name}` : ""},`,
    "Health Reset Pathಗೆ ಸ್ವಾಗತ! ನೀವು ನಮ್ಮೊಂದಿಗೆ ಸೇರಿರುವುದು ನಮಗೆ ತುಂಬಾ ಸಂತೋಷ ತಂದಿದೆ.",
    `${c ? `${c} ನಿರ್ವಹಣೆಯತ್ತ` : "ನಿಮ್ಮ ಆರೋಗ್ಯದ ಕಾಳಜಿಯತ್ತ"} ಮೊದಲ ಹೆಜ್ಜೆ ಇಡುವುದು ದೊಡ್ಡ ವಿಷಯ. ಶುರು ಮಾಡುವ ಮೂಲಕ ನೀವು ಅತ್ಯಂತ ಕಷ್ಟದ ಕೆಲಸವನ್ನು ಈಗಾಗಲೇ ಮಾಡಿದ್ದೀರಿ.`,
    `${months ? `ಮುಂದಿನ ${months} ತಿಂಗಳಲ್ಲಿ` : "ಮುಂದಿನ ತಿಂಗಳುಗಳಲ್ಲಿ"} ನಿಮ್ಮ ಆರೋಗ್ಯವನ್ನು ಚೆನ್ನಾಗಿ ಅರ್ಥಮಾಡಿಕೊಳ್ಳಲು ಮತ್ತು ಸರಳ ಆರೋಗ್ಯಕರ ಅಭ್ಯಾಸಗಳನ್ನು ಬೆಳೆಸಿಕೊಳ್ಳಲು ನಾವು ಸಹಾಯ ಮಾಡುತ್ತೇವೆ, ಮತ್ತು ಪ್ರಯಾಣದುದ್ದಕ್ಕೂ ನಿಮ್ಮ ಜೊತೆಗಿರುತ್ತೇವೆ. ಯಾವುದೇ ಒತ್ತಡವಿಲ್ಲ, ಗೊಂದಲವಿಲ್ಲ, ನಿಮ್ಮ ದಿನಚರಿಗೆ ಹೊಂದುವ ಸಣ್ಣ ಸಣ್ಣ ಹೆಜ್ಜೆಗಳು ಮಾತ್ರ.`,
    [
      "ಮುಂದೆ ಏನಿರುತ್ತದೆ:",
      "• *ಹಂತ 1*: ನಿಮ್ಮ ಈಗಿನ ಆರೋಗ್ಯವನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳುವುದು ಮತ್ತು ಕಾರ್ಯಕ್ರಮಕ್ಕೆ ಹೊಂದಿಕೊಳ್ಳುವುದು",
      `• *ಹಂತ 2*: ಆಹಾರ ಮತ್ತು ಚಟುವಟಿಕೆಯ ಆರೋಗ್ಯಕರ ದಿನಚರಿ ಶುರು ಮಾಡುವುದು, ${c ? `${c} ನಿರ್ವಹಣೆಗಾಗಿ` : "ಆರೋಗ್ಯದ ಕಾಳಜಿಗಾಗಿ"}`,
      "• *ಹಂತ 3*: ನಿಮ್ಮ ಪ್ರಗತಿಯನ್ನು ಉಳಿಸಿಕೊಳ್ಳುವುದು ಮತ್ತು ಈ ಅಭ್ಯಾಸಗಳನ್ನು ನಿಮ್ಮ ಜೀವನಶೈಲಿಯ ಭಾಗವಾಗಿಸುವುದು",
    ].join("\n"),
    "ನೆನಪಿಡಿ, ನೀವು ಒಬ್ಬರೇ ಅಲ್ಲ. ಮಾರ್ಗದರ್ಶನ ನೀಡಲು, ಬೆಂಬಲಿಸಲು ಮತ್ತು ಬೇಕಾದಾಗಲೆಲ್ಲಾ ನಿಮ್ಮ ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಲು ನಮ್ಮ ತಂಡ ಪ್ರಯಾಣದುದ್ದಕ್ಕೂ ನಿಮ್ಮ ಜೊತೆಗಿರುತ್ತದೆ.",
    "ನಿಮ್ಮ ಆರೋಗ್ಯ ಪ್ರಯಾಣದ ಭಾಗವಾಗಲು ನಾವು ಉತ್ಸುಕರಾಗಿದ್ದೇವೆ.",
  ].join("\n\n");

  return [
    `Hello${name ? ` ${name}` : ""},`,
    "Welcome to Health Reset Path! We're really happy to have you with us.",
    `Taking the first step to manage your ${c || "health"} is a big deal, and you've already done the hardest part by getting started.`,
    `${months ? `Over the next ${months} months` : "Over the coming months"}, we'll help you understand your health better, build simple healthy habits, and support you throughout the journey. No strict pressure, no confusion, just small steps that fit into your daily life.`,
    [
      "Here's what to expect:",
      "• *Phase 1*: Understand your current health and get comfortable with the programme",
      `• *Phase 2*: Start building healthy routines for food, activity and ${c ? `managing your ${c}` : "your health"}`,
      "• *Phase 3*: Maintain your progress and make these habits part of your lifestyle",
    ].join("\n"),
    "And remember, you're not doing this alone. Our team will be with you throughout the journey to guide, support and answer your questions whenever needed.",
    "We're excited to be part of your health journey.",
  ].join("\n\n");
}
