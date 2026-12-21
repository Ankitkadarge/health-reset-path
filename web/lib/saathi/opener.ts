// COPY of ../lib/saathi/opener.ts. Do not edit here: edit the original and run npm run sync:planner.
// Saathi's first message of the day, shown when the client opens the app.
// The AI writes a personal greeting (yesterday's win, or a kind question about what got in the way) and picks
// today's goal: one step from today's list. Today's list itself is built here from the approved plan, never by the AI.
// If the AI fails or writes something it must not, a fixed greeting in the client's language is used instead.
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";
import { openerSystem } from "./prompt";
import { briefFor, SAATHI_MODEL, todaysItems, type Context } from "./saathi";
import { itemLabel, listLines, type DayItem } from "./checklist";
import { hasBannedWording } from "../planner/checks";
import { istHour } from "../planner/day";

const Opener = z.object({
  text: z.string().describe("Saathi's greeting: 2 short lines at most, in the client's language"),
  goal: z.string().describe("Today's goal in a few words, in the client's language: ONE step from today's list"),
});

type OpenerLang = "hi" | "kn" | "en";
const lang = (l: string | null | undefined): OpenerLang => (l === "hi" || l === "kn" ? l : "en");
export const partOfDay = (hour: number) => (hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening");

// Hindi and Kannada were written by AI: a native speaker must check them before real clients get them.
const LIST: Record<OpenerLang, { goal: string; list: (day: string) => string; tick: string }> = {
  en: { goal: "Today's goal", list: (d) => `*Today's list*${d && ` (day ${d})`}`, tick: "Tick off each step in the Today tab, or just tell me how it went." },
  hi: { goal: "आज का लक्ष्य", list: (d) => `*आज की सूची*${d && ` (दिन ${d})`}`, tick: "हर कदम \"आज\" टैब में टिक करें, या बस मुझे बताइए कैसा रहा।" },
  kn: { goal: "ಇಂದಿನ ಗುರಿ", list: (d) => `*ಇಂದಿನ ಪಟ್ಟಿ*${d && ` (${d}ನೇ ದಿನ)`}`, tick: "ಪ್ರತಿ ಹೆಜ್ಜೆಯನ್ನು \"ಇಂದು\" ಟ್ಯಾಬ್‌ನಲ್ಲಿ ಟಿಕ್ ಮಾಡಿ, ಅಥವಾ ಹೇಗಾಯಿತು ಎಂದು ನನಗೆ ತಿಳಿಸಿ." },
};

/** The whole first message: the greeting, today's goal, then today's list. *Stars* mark bold words. */
export function morningMessage(o: { greeting: string; goal?: string | null; items: DayItem[]; language: string | null | undefined; day?: number | null }): string {
  const t = LIST[lang(o.language)];
  const parts = [o.greeting.trim()];
  if (o.goal?.trim()) parts.push(`🎯 *${t.goal}:* ${o.goal.trim()}`);
  if (o.items.length) parts.push([t.list(o.day ? String(o.day) : ""), ...listLines(o.items, o.language)].join("\n"), t.tick);
  return parts.join("\n\n");
}

/** The first message of the day, written by the AI and checked. Throws when the AI fails or writes something it must not. */
export async function dailyOpener(ctx: Context, client: OpenAI = new OpenAI(), now: Date = new Date()): Promise<string> {
  const brief = briefFor(ctx, lang(ctx.language), now);
  const response = await client.responses.parse({
    model: SAATHI_MODEL,
    reasoning: { effort: "low" },
    instructions: openerSystem(brief, partOfDay(istHour(now))),
    input: "Write today's first message.",
    text: { format: zodTextFormat(Opener, "saathi_opener") },
    store: false,
  });
  const out = Opener.parse(response.output_parsed ?? JSON.parse(response.output_text));
  const text = out.text.trim(), goal = out.goal.trim();
  if (!text || text.length > 700 || hasBannedWording(text)) throw new Error("The first message of the day failed the checks.");
  if (goal.length > 120 || hasBannedWording(goal)) throw new Error("Today's goal failed the checks.");
  return morningMessage({ greeting: text, goal, items: todaysItems(ctx, now), language: ctx.language, day: ctx.programme?.day ?? null });
}

const FALLBACK: Record<OpenerLang, Record<"morning" | "afternoon" | "evening", (n: string, day: string) => string>> = {
  en: {
    morning: (n, d) => `Good morning ${n}!${d && ` Day ${d} of your programme.`} How did you sleep? And did you take your morning medicines as your doctor prescribed?`,
    afternoon: (n, d) => `Hello ${n}!${d && ` Day ${d} of your programme.`} How is your day going? Send me a photo of your lunch when you have it.`,
    evening: (n, d) => `Good evening ${n}!${d && ` Day ${d} of your programme.`} Did you manage your walk today? Tell me how it went, even if it was a short one.`,
  },
  hi: {
    morning: (n, d) => `सुप्रभात ${n} जी!${d && ` आज आपके प्रोग्राम का दिन ${d} है।`} रात को नींद कैसी रही? और क्या सुबह की दवा डॉक्टर के बताए अनुसार ले ली?`,
    afternoon: (n, d) => `नमस्ते ${n} जी!${d && ` आज आपके प्रोग्राम का दिन ${d} है।`} अब तक दिन कैसा रहा? दोपहर के खाने की फ़ोटो भेजिए।`,
    evening: (n, d) => `शुभ संध्या ${n} जी!${d && ` आज आपके प्रोग्राम का दिन ${d} है।`} क्या आज टहलना हो पाया? थोड़ा ही सही, बताइए कैसा रहा।`,
  },
  kn: {
    morning: (n, d) => `ಶುಭೋದಯ ${n}!${d && ` ಇಂದು ನಿಮ್ಮ ಕಾರ್ಯಕ್ರಮದ ${d}ನೇ ದಿನ.`} ರಾತ್ರಿ ನಿದ್ದೆ ಹೇಗಿತ್ತು? ಬೆಳಗಿನ ಔಷಧಿಯನ್ನು ವೈದ್ಯರು ಹೇಳಿದಂತೆ ತೆಗೆದುಕೊಂಡಿರಾ?`,
    afternoon: (n, d) => `ನಮಸ್ಕಾರ ${n}!${d && ` ಇಂದು ನಿಮ್ಮ ಕಾರ್ಯಕ್ರಮದ ${d}ನೇ ದಿನ.`} ಇವತ್ತು ದಿನ ಹೇಗೆ ಸಾಗುತ್ತಿದೆ? ಮಧ್ಯಾಹ್ನದ ಊಟದ ಫೋಟೋ ಕಳುಹಿಸಿ.`,
    evening: (n, d) => `ಶುಭ ಸಂಜೆ ${n}!${d && ` ಇಂದು ನಿಮ್ಮ ಕಾರ್ಯಕ್ರಮದ ${d}ನೇ ದಿನ.`} ಇವತ್ತು ನಡಿಗೆ ಮಾಡಲು ಆಯಿತಾ? ಸ್ವಲ್ಪ ನಡೆದಿದ್ದರೂ ಹೇಳಿ.`,
  },
};

/** A fixed first message, used when the AI is not available. With today's list, the walk is today's goal. */
export function openerFallback(language: string | null | undefined, name: string, day: number | null | undefined, now: Date = new Date(), items: DayItem[] = []): string {
  const greeting = FALLBACK[lang(language)][partOfDay(istHour(now))](name, day ? String(day) : "");
  const walk = items.find((i) => i.kind === "walk");
  return morningMessage({ greeting, goal: walk ? itemLabel(walk, language) : null, items, language, day: day ?? null });
}
