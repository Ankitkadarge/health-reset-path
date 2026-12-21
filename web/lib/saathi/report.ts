// COPY of ../lib/saathi/report.ts. Do not edit here: edit the original and run npm run sync:planner.
// Saathi's report at the end of the day, in the chat: what was done from today's list (✓ done, 🌱 started), a kind
// word for each step done, what went well, one small step for tomorrow and one simple self-care idea.
// The list and the counts are worked out here, never by the AI. The AI only writes the kind words, and they are
// checked; if the AI fails or writes something it must not, fixed words in the client's language are used.
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";
import { LANG } from "./prompt";
import { SAATHI_MODEL, firstName } from "./saathi";
import { hasBannedWording } from "../planner/checks";
import { itemLabel, listForAI, listLang, progress, type DayItem, type ListLang, type Tick } from "./checklist";

export const ReportWords = z.object({
  praise: z.array(z.object({
    key: z.string().describe("The key of a step that is done or partly done today, exactly as in the list"),
    line: z.string().describe("A short, specific word of praise for that step, at most 10 words"),
  })).describe("One entry for each step that is done or partly done today, in the list's order"),
  went_well: z.string().describe("One short line: what went well today"),
  tomorrow: z.string().describe("One short line that starts with the word for tomorrow: ONE small, realistic step for tomorrow, taken from today's list or the approved plan"),
  self_care: z.string().describe("One short line: a simple, kind self-care idea for tonight or tomorrow, such as rest, going to bed on time, a few slow breaths, or time with family"),
});
export type ReportWords = z.infer<typeof ReportWords>;

export type ReportInput = {
  name: string;
  language: string | null | undefined;
  day: number | null;                 // programme day
  items: DayItem[];
  ticks: Tick[];
  notes?: string[];                    // today's check-ins in short words, e.g. "Walked 20 min (one-tap)"
  weekly_target?: string | null;
};

function reportSystem(r: ReportInput, lang: ListLang): string {
  return `You are Saathi, the daily companion of Health Reset Path, a programme that helps adults in India manage metabolic conditions. You are a friendly companion, not a doctor or nurse.
Write the kind words for ${firstName(r.name)}'s end-of-day report. The app shows today's list and the counts itself; you only write the words below.

Today's list (key, step from their clinician-approved plan, today's status)
${listForAI(r.items, r.ticks).map((l) => `- ${l}`).join("\n")}
${r.notes?.length ? `\nWhat they told Saathi today\n${r.notes.map((n) => `- ${n}`).join("\n")}\n` : ""}${r.weekly_target ? `\nThis week's target: ${r.weekly_target}\n` : ""}
How to write it
- praise: for each step that is done or partly done, a short, warm, specific word (partly done: praise the start). Nothing for open or missed steps.
- went_well: one line on what went well today.
- tomorrow: start with the word for tomorrow, then ONE small, realistic step from their list or plan, kindly (no "you failed", no "you should have").
- self_care: one simple, kind self-care idea for tonight or tomorrow: rest, going to bed on time, a few slow breaths, a short chat with family. Never food, sweets or drinks as a reward.
- Write in ${LANG[lang]}. Plain everyday words, no jargon, no emoji.
- Never give medical advice, never mention medicines beyond "as your doctor prescribed", never mention weight, sugar readings or test results, never promise results, never use the words cure, guaranteed, reverse diabetes, or get off medication.`;
}

const MAX_LINE = 160;
function checked(w: ReportWords, keys: Set<string>): ReportWords {
  const lines = [w.went_well, w.tomorrow, w.self_care, ...w.praise.map((p) => p.line)].map((s) => s.trim());
  if (lines.some((s) => !s || s.length > MAX_LINE || hasBannedWording(s))) throw new Error("The report's words failed the checks.");
  return { ...w, praise: w.praise.filter((p) => keys.has(p.key)).map((p) => ({ key: p.key, line: p.line.trim() })),
    went_well: w.went_well.trim(), tomorrow: w.tomorrow.trim(), self_care: w.self_care.trim() };
}

/** The AI's kind words for today's report, checked. Throws when the AI fails or writes something it must not. */
export async function reportWords(r: ReportInput, client: OpenAI = new OpenAI()): Promise<ReportWords> {
  const lang = listLang(r.language);
  const response = await client.responses.parse({
    model: SAATHI_MODEL,
    reasoning: { effort: "low" },
    instructions: reportSystem(r, lang),
    input: "Write the words for today's report.",
    text: { format: zodTextFormat(ReportWords, "saathi_report") },
    store: false,
  });
  const words = ReportWords.parse(response.output_parsed ?? JSON.parse(response.output_text));
  const p = progress(r.items, r.ticks);
  return checked(words, new Set(p.items.filter((i) => i.status === "done" || i.status === "partly").map((i) => i.key)));
}

// Hindi and Kannada were written by AI: a native speaker must check them before real clients get them.
const T: Record<ListLang, {
  title: (day: number | null) => string; count: (done: number, total: number) => string; open: string; partly: string;
  praise: Record<DayItem["kind"], string>; wentWell: (done: number) => string; tomorrow: (step: string | null) => string; selfCare: string;
}> = {
  en: {
    title: (d) => `*Your day${d ? `, day ${d}` : ""}*`,
    count: (d, t) => `${d} of ${t} steps done today.`,
    open: "Still open", partly: "a good start",
    praise: { sleep: "thank you for telling me", meds: "well done for keeping to your doctor's plan", meal: "nicely done, just as planned", walk: "every step counts", habit: "a good habit, keep it going" },
    wentWell: (d) => (d >= 3 ? "You kept going all day. That is how habits grow." : "You made a start today, and every small step counts."),
    tomorrow: (s) => (s ? `Tomorrow, try to tick off: ${s}.` : "Tomorrow, keep the same rhythm."),
    selfCare: "Rest well tonight and try to go to bed on time.",
  },
  hi: {
    title: (d) => `*आपका दिन${d ? `, दिन ${d}` : ""}*`,
    count: (d, t) => `आज ${t} में से ${d} कदम पूरे हुए।`,
    open: "अभी बाकी", partly: "अच्छी शुरुआत",
    praise: { sleep: "बताने के लिए धन्यवाद", meds: "शाबाश, यह बहुत ज़रूरी है", meal: "बहुत बढ़िया, प्लान के अनुसार", walk: "हर कदम मायने रखता है", habit: "अच्छी आदत, ऐसे ही जारी रखें" },
    wentWell: (d) => (d >= 3 ? "आपने पूरे दिन साथ निभाया। आदतें ऐसे ही बनती हैं।" : "आज आपने शुरुआत की, और हर छोटा कदम मायने रखता है।"),
    tomorrow: (s) => (s ? `कल कोशिश करें: ${s}।` : "कल भी यही लय बनाए रखें।"),
    selfCare: "आज रात अच्छे से आराम करें और समय पर सोने की कोशिश करें।",
  },
  kn: {
    title: (d) => `*ನಿಮ್ಮ ದಿನ${d ? `, ${d}ನೇ ದಿನ` : ""}*`,
    count: (d, t) => `ಇಂದು ${t} ಹೆಜ್ಜೆಗಳಲ್ಲಿ ${d} ಪೂರ್ಣವಾಗಿವೆ.`,
    open: "ಇನ್ನೂ ಬಾಕಿ", partly: "ಒಳ್ಳೆಯ ಆರಂಭ",
    praise: { sleep: "ತಿಳಿಸಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದ", meds: "ಶಭಾಷ್, ಇದು ತುಂಬಾ ಮುಖ್ಯ", meal: "ಚೆನ್ನಾಗಿದೆ, ಯೋಜನೆಯಂತೆ", walk: "ಪ್ರತಿ ಹೆಜ್ಜೆಯೂ ಮುಖ್ಯ", habit: "ಒಳ್ಳೆಯ ಅಭ್ಯಾಸ, ಹೀಗೆಯೇ ಮುಂದುವರಿಸಿ" },
    wentWell: (d) => (d >= 3 ? "ಇಡೀ ದಿನ ನೀವು ಮುಂದುವರಿದಿರಿ. ಅಭ್ಯಾಸಗಳು ಹೀಗೆಯೇ ಬೆಳೆಯುತ್ತವೆ." : "ಇಂದು ನೀವು ಶುರು ಮಾಡಿದಿರಿ, ಪ್ರತಿ ಸಣ್ಣ ಹೆಜ್ಜೆಯೂ ಮುಖ್ಯ."),
    tomorrow: (s) => (s ? `ನಾಳೆ ಇದನ್ನು ಪೂರ್ಣಗೊಳಿಸಲು ಪ್ರಯತ್ನಿಸಿ: ${s}.` : "ನಾಳೆಯೂ ಇದೇ ಲಯ ಮುಂದುವರಿಸಿ."),
    selfCare: "ಇಂದು ರಾತ್ರಿ ಚೆನ್ನಾಗಿ ವಿಶ್ರಾಂತಿ ಪಡೆಯಿರಿ, ಸಮಯಕ್ಕೆ ಮಲಗಲು ಪ್ರಯತ್ನಿಸಿ.",
  },
};

/** The fixed words, used when the AI is not available or its words fail the checks. */
export function fallbackWords(r: ReportInput): ReportWords {
  const lang = listLang(r.language);
  const t = T[lang];
  const p = progress(r.items, r.ticks);
  const firstOpen = p.items.find((i) => i.status === "open" || i.status === "partly");
  return {
    praise: p.items.filter((i) => i.status === "done" || i.status === "partly").map((i) => ({ key: i.key, line: i.status === "partly" ? t.partly : t.praise[i.kind] })),
    went_well: t.wentWell(p.done),
    tomorrow: t.tomorrow(firstOpen ? itemLabel(firstOpen, lang) : null),
    self_care: t.selfCare,
  };
}

/** The report message: title, count, each step done with its kind word, what is still open, then the three lines. */
export function reportText(r: ReportInput, words: ReportWords): string {
  const lang = listLang(r.language);
  const t = T[lang];
  const p = progress(r.items, r.ticks);
  const praise = new Map(words.praise.map((w) => [w.key, w.line]));
  const fallback = fallbackWords(r);
  const fallbackPraise = new Map(fallback.praise.map((w) => [w.key, w.line]));
  const doneLines = p.items.filter((i) => i.status === "done" || i.status === "partly")
    .map((i) => `${i.status === "done" ? "✓" : "🌱"} ${itemLabel(i, lang)}: ${praise.get(i.key) ?? fallbackPraise.get(i.key) ?? ""}`);
  const open = p.items.filter((i) => i.status === "open" || i.status === "missed").map((i) => itemLabel(i, lang));
  return [
    `${t.title(r.day)}\n${t.count(p.done, p.total)}`,
    ...(doneLines.length ? [doneLines.join("\n")] : []),
    ...(open.length ? [`${t.open}: ${open.join(", ")}`] : []),
    [`💪 ${words.went_well}`, `🎯 ${words.tomorrow}`, `🌙 ${words.self_care}`].join("\n"),
  ].join("\n\n");
}
