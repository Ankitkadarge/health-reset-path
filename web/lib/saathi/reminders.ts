// COPY of ../lib/saathi/reminders.ts. Do not edit here: edit the original and run npm run sync:planner.
// Saathi's phone reminders: when one goes out, and what it says. No AI, no health details:
// the words show on the lock screen, so they never mention conditions, readings or medicines.
// Sent by /api/cron/remind/{morning|evening} (around 8:00 and 19:00 India time) to clients who turned reminders on.
import { firstName } from "./saathi";

export type Slot = "morning" | "evening";
export type ReminderKind = Slot | "nudge";
export type ReminderLang = "hi" | "en" | "kn";

/**
 * Which reminder to send, if any. quietDays = whole days (India time) since the client last opened the app,
 * chatted or checked in, or since their first plan was approved if they have not done any of that yet.
 * - 0: they are already here today, so nothing.
 * - 1: the normal daily rhythm, a morning note and an evening note.
 * - 2: one gentle morning note, nothing in the evening.
 * - 3 or more: nothing. The care team already has an alert to follow up in person. Saathi never nags.
 */
export function pickReminder(slot: Slot, quietDays: number): ReminderKind | null {
  if (!Number.isInteger(quietDays) || quietDays <= 0) return null;
  if (quietDays === 1) return slot;
  if (quietDays === 2 && slot === "morning") return "nudge";
  return null;
}

// Hindi and Kannada were written by AI: a native speaker must check them before real clients get them.
const TEXT: Record<ReminderLang, Record<ReminderKind | "confirm", (name: string) => string>> = {
  en: {
    morning: (n) => `Good morning${n ? `, ${n}` : ""}! Your plan for today is ready. Tap to check in.`,
    evening: (n) => `${n ? `${n}, how` : "How"} did today go? Tell me in one tap.`,
    nudge: (n) => `${n ? `${n}, I` : "I"} haven't heard from you for 2 days. No pressure. Tap when you're ready.`,
    confirm: () => "Reminders are on. I'll remind you around 8 in the morning.",
  },
  hi: {
    morning: (n) => `सुप्रभात${n ? `, ${n} जी` : ""}! आज का प्लान तैयार है। जानकारी देने के लिए टैप करें।`,
    evening: (n) => `${n ? `${n} जी, ` : ""}आज का दिन कैसा रहा? एक टैप में बताइए।`,
    nudge: (n) => `${n ? `${n} जी, ` : ""}दो दिन से आपकी कोई ख़बर नहीं मिली। कोई जल्दी नहीं, जब मन हो तब टैप करें।`,
    confirm: () => "रिमाइंडर चालू हो गए। मैं आपको सुबह लगभग 8 बजे याद दिलाऊँगी।",
  },
  kn: {
    morning: (n) => `ಶುಭೋದಯ${n ? `, ${n}` : ""}! ಇಂದಿನ ಯೋಜನೆ ಸಿದ್ಧವಾಗಿದೆ. ಮಾಹಿತಿ ನೀಡಲು ಟ್ಯಾಪ್ ಮಾಡಿ.`,
    evening: (n) => `${n ? `${n}, ` : ""}ಇಂದಿನ ದಿನ ಹೇಗಿತ್ತು? ಒಂದೇ ಟ್ಯಾಪ್‌ನಲ್ಲಿ ತಿಳಿಸಿ.`,
    nudge: (n) => `${n ? `${n}, ` : ""}ಎರಡು ದಿನಗಳಿಂದ ನಿಮ್ಮಿಂದ ಸುದ್ದಿ ಇಲ್ಲ. ಆತುರವಿಲ್ಲ, ಸಿದ್ಧರಾದಾಗ ಟ್ಯಾಪ್ ಮಾಡಿ.`,
    confirm: () => "ರಿಮೈಂಡರ್‌ಗಳು ಆನ್ ಆಗಿವೆ. ಬೆಳಿಗ್ಗೆ ಸುಮಾರು 8 ಗಂಟೆಗೆ ನಾನು ನೆನಪಿಸುತ್ತೇನೆ.",
  },
};

export type ReminderPayload = { title: string; body: string; url: string; tag: string; lang: ReminderLang };

/** What the phone shows. Tapping it opens the client's app in their language. A new reminder replaces an unread one. */
export function reminderPayload(kind: ReminderKind | "confirm", language: string, name: string): ReminderPayload {
  const lang: ReminderLang = language === "hi" || language === "kn" ? language : "en";
  return { title: "Saathi", body: TEXT[lang][kind](firstName(name ?? "")), url: `/${lang}/app`, tag: "saathi-reminder", lang };
}
