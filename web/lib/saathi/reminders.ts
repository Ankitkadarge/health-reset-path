// COPY of ../lib/saathi/reminders.ts. Do not edit here: edit the original and run npm run sync:planner.
// Saathi's phone reminders: when one goes out, and what it says. No AI, no health details:
// the words show on the lock screen, so they never mention conditions, readings or medicines.
// Sent by /api/cron/remind/{morning|evening} (around 8:00 and 19:00 India time) to clients who turned reminders on,
// and by /api/cron/report (around 21:00) when the day's report is in the chat. At most 3 a day, usually fewer.
import { firstName } from "./saathi";

export type Slot = "morning" | "evening";
export type ReminderKind = Slot | "nudge" | "steps_left" | "report";
export type ReminderLang = "hi" | "en" | "kn";
export type StepCounts = { done: number; total: number };

/**
 * Which reminder to send, if any. quietDays = whole days (India time) since the client last opened the app,
 * chatted or checked in, or since their first plan was approved if they have not done any of that yet.
 * stepsLeft = steps of today's list not done yet (null when there is no list).
 * - 0: they are already here today. In the evening, one kind note only if steps of today's list are still open.
 * - 1: the normal daily rhythm, a morning note and an evening note.
 * - 2: one gentle morning note, nothing in the evening.
 * - 3 or more: nothing. The care team already has an alert to follow up in person. Saathi never nags.
 */
export function pickReminder(slot: Slot, quietDays: number, stepsLeft: number | null = null): ReminderKind | null {
  if (!Number.isInteger(quietDays) || quietDays < 0) return null;
  if (quietDays === 0) return slot === "evening" && Number.isInteger(stepsLeft) && (stepsLeft as number) > 0 ? "steps_left" : null;
  if (quietDays === 1) return slot;
  if (quietDays === 2 && slot === "morning") return "nudge";
  return null;
}

// Hindi and Kannada were written by AI: a native speaker must check them before real clients get them.
const TEXT: Record<ReminderLang, Record<ReminderKind | "confirm", (name: string, c?: StepCounts) => string>> = {
  en: {
    morning: (n) => `Good morning${n ? `, ${n}` : ""}! Today's list is ready. Tap to see it.`,
    evening: (n) => `${n ? `${n}, how` : "How"} did today go? Tell me in one tap.`,
    nudge: (n) => `${n ? `${n}, I` : "I"} haven't heard from you for 2 days. No pressure. Tap when you're ready.`,
    steps_left: (n, c) => (c && c.done > 0
      ? `${n ? `${n}, ` : ""}${c.done} of ${c.total} steps done today. Well done! Tap to see what's left.`
      : `${n ? `${n}, t` : "T"}oday's list is waiting for you. Tap when you have a minute.`),
    report: (n) => `${n ? `${n}, y` : "Y"}our report for today is ready. Tap to see how your day went.`,
    confirm: () => "Reminders are on. I'll remind you around 8 in the morning.",
  },
  hi: {
    morning: (n) => `सुप्रभात${n ? `, ${n} जी` : ""}! आज की सूची तैयार है। देखने के लिए टैप करें।`,
    evening: (n) => `${n ? `${n} जी, ` : ""}आज का दिन कैसा रहा? एक टैप में बताइए।`,
    nudge: (n) => `${n ? `${n} जी, ` : ""}दो दिन से आपकी कोई ख़बर नहीं मिली। कोई जल्दी नहीं, जब मन हो तब टैप करें।`,
    steps_left: (n, c) => (c && c.done > 0
      ? `${n ? `${n} जी, ` : ""}आज ${c.total} में से ${c.done} कदम पूरे, शाबाश! बाकी देखने के लिए टैप करें।`
      : `${n ? `${n} जी, ` : ""}आज की सूची आपका इंतज़ार कर रही है। समय मिले तो टैप करें।`),
    report: (n) => `${n ? `${n} जी, ` : ""}आज की रिपोर्ट तैयार है। दिन कैसा रहा, देखने के लिए टैप करें।`,
    confirm: () => "रिमाइंडर चालू हो गए। मैं आपको सुबह लगभग 8 बजे याद दिलाऊँगी।",
  },
  kn: {
    morning: (n) => `ಶುಭೋದಯ${n ? `, ${n}` : ""}! ಇಂದಿನ ಪಟ್ಟಿ ಸಿದ್ಧವಾಗಿದೆ. ನೋಡಲು ಟ್ಯಾಪ್ ಮಾಡಿ.`,
    evening: (n) => `${n ? `${n}, ` : ""}ಇಂದಿನ ದಿನ ಹೇಗಿತ್ತು? ಒಂದೇ ಟ್ಯಾಪ್‌ನಲ್ಲಿ ತಿಳಿಸಿ.`,
    nudge: (n) => `${n ? `${n}, ` : ""}ಎರಡು ದಿನಗಳಿಂದ ನಿಮ್ಮಿಂದ ಸುದ್ದಿ ಇಲ್ಲ. ಆತುರವಿಲ್ಲ, ಸಿದ್ಧರಾದಾಗ ಟ್ಯಾಪ್ ಮಾಡಿ.`,
    steps_left: (n, c) => (c && c.done > 0
      ? `${n ? `${n}, ` : ""}ಇಂದು ${c.total} ಹೆಜ್ಜೆಗಳಲ್ಲಿ ${c.done} ಮುಗಿದಿವೆ, ಶಭಾಷ್! ಉಳಿದವನ್ನು ನೋಡಲು ಟ್ಯಾಪ್ ಮಾಡಿ.`
      : `${n ? `${n}, ` : ""}ಇಂದಿನ ಪಟ್ಟಿ ನಿಮಗಾಗಿ ಕಾಯುತ್ತಿದೆ. ಸಮಯ ಸಿಕ್ಕಾಗ ಟ್ಯಾಪ್ ಮಾಡಿ.`),
    report: (n) => `${n ? `${n}, ` : ""}ಇಂದಿನ ವರದಿ ಸಿದ್ಧವಾಗಿದೆ. ದಿನ ಹೇಗಿತ್ತು ಎಂದು ನೋಡಲು ಟ್ಯಾಪ್ ಮಾಡಿ.`,
    confirm: () => "ರಿಮೈಂಡರ್‌ಗಳು ಆನ್ ಆಗಿವೆ. ಬೆಳಿಗ್ಗೆ ಸುಮಾರು 8 ಗಂಟೆಗೆ ನಾನು ನೆನಪಿಸುತ್ತೇನೆ.",
  },
};

export type ReminderPayload = { title: string; body: string; url: string; tag: string; lang: ReminderLang };

/** What the phone shows. Tapping it opens the client's app in their language. A new reminder replaces an unread one. */
export function reminderPayload(kind: ReminderKind | "confirm", language: string, name: string, counts?: StepCounts): ReminderPayload {
  const lang: ReminderLang = language === "hi" || language === "kn" ? language : "en";
  return { title: "Saathi", body: TEXT[lang][kind](firstName(name ?? ""), counts), url: `/${lang}/app`, tag: "saathi-reminder", lang };
}
