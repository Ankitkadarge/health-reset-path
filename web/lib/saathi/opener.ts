// COPY of ../lib/saathi/opener.ts. Do not edit here: edit the original and run npm run sync:planner.
// Saathi's first message of the day, shown when the client opens the app.
// It is personal (yesterday's win, or a kind question about what got in the way) and points to one thing in today's plan.
// If the AI fails or writes something it must not, a fixed message in the client's language is used instead.
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";
import { openerSystem } from "./prompt";
import { briefFor, SAATHI_MODEL, type Context } from "./saathi";
import { hasBannedWording } from "../planner/checks";
import { istHour } from "../planner/day";

const Opener = z.object({ text: z.string().describe("Saathi's first message today: 2 to 3 short lines in the client's language") });

type OpenerLang = "hi" | "kn" | "en";
const lang = (l: string | null | undefined): OpenerLang => (l === "hi" || l === "kn" ? l : "en");
export const partOfDay = (hour: number) => (hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening");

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
  const text = Opener.parse(response.output_parsed ?? JSON.parse(response.output_text)).text.trim();
  if (!text || text.length > 700 || hasBannedWording(text)) throw new Error("The first message of the day failed the checks.");
  return text;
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

/** A fixed first message, used when the AI is not available. */
export function openerFallback(language: string | null | undefined, name: string, day: number | null | undefined, now: Date = new Date()): string {
  return FALLBACK[lang(language)][partOfDay(istHour(now))](name, day ? String(day) : "");
}
