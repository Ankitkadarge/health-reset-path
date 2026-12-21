// COPY of ../lib/saathi/checklist.ts. Do not edit here: edit the original and run npm run sync:planner.
// Today's list: the day's small steps, taken only from the clinician-approved plan. Nothing new, no AI:
// how they slept, medicines exactly as their doctor prescribed, the three main meals, the walk, and up to 3 daily habits.
// Every step has a fixed key, so a tick in the app, a one-tap check-in and a chat message all land on the same step.
import { planDayIndex } from "../planner/day";

export type ListLang = "en" | "hi" | "kn";
export type ItemKind = "sleep" | "meds" | "meal" | "walk" | "habit";
export type TickStatus = "done" | "partly" | "missed";
export type Tick = { item: string; status: TickStatus };
export type ItemStatus = TickStatus | "open";
export type MealName = "breakfast" | "lunch" | "dinner";

export type DayItem = {
  key: string;            // sleep, meds, meal:lunch, walk, habit:0 ...
  kind: ItemKind;
  meal: MealName | null;
  time: string | null;    // "13:30" for meals
  minutes: number | null; // the walk's daily minutes this week
  text: string | null;    // the plan's own words: foods for a meal, what to do for the walk, the habit itself
  note: string | null;    // when, for a habit
};

/** The keys the database accepts (it checks the same pattern). */
export const ITEM_KEY = /^(sleep|meds|walk|meal:(breakfast|lunch|dinner)|habit:[0-9])$/;
export const MAX_HABITS = 3;

type PlanLike = {
  diet_plan?: { days?: { meals?: { slot?: string; time?: string; items?: { food?: string }[] }[] }[] };
  activity_plan?: { weeks?: { week?: string; daily_minutes?: number; what?: string }[] };
  daily_habits?: { habit?: string; when?: string }[];
  medication_reminders?: { medicine?: string }[];
};

/** "Week 1-2" -> [1, 2]; "Weeks 5+" -> [5, Infinity]; "Week 3" -> [3, 3]. */
function weekRange(label: unknown): [number, number] | null {
  const s = String(label ?? "");
  let m = s.match(/(\d+)\s*(?:-|–|—|to)\s*(\d+)/);
  if (m) return [Number(m[1]), Number(m[2])];
  m = s.match(/(\d+)\s*\+/);
  if (m) return [Number(m[1]), Number.POSITIVE_INFINITY];
  m = s.match(/(\d+)/);
  return m ? [Number(m[1]), Number(m[1])] : null;
}

/** This week's walking step from the plan's gentle build-up: the stage whose weeks include today, else the latest stage reached. */
export function walkStage(plan: unknown, programmeDay: number | null | undefined) {
  const weeks = (plan as PlanLike | null)?.activity_plan?.weeks;
  if (!Array.isArray(weeks) || weeks.length === 0) return null;
  const week = Math.max(1, Math.ceil((programmeDay && programmeDay > 0 ? programmeDay : 1) / 7));
  let reached: (typeof weeks)[number] | null = null;
  let reachedStart = 0;
  for (const w of weeks) {
    const r = weekRange(w.week);
    if (!r) continue;
    if (week >= r[0] && week <= r[1]) return w;
    if (r[0] <= week && r[0] >= reachedStart) { reached = w; reachedStart = r[0]; }
  }
  return reached ?? weeks[0];
}

/** The walk's daily minutes this week, or null when the plan gives none. */
export function walkMinutes(plan: unknown, programmeDay: number | null | undefined): number | null {
  const n = walkStage(plan, programmeDay)?.daily_minutes;
  return typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

const MEALS: [MealName, RegExp][] = [["breakfast", /breakfast/i], ["lunch", /lunch/i], ["dinner", /dinner/i]];
const MED_WORDS = /\b(medicines?|medications?|tablets?|pills?|doses?|insulin|injections?)\b/i;

/** Today's steps, in the order of the day. Day of the meal plan as everywhere else: day 1 is the day this plan was approved. */
export function dayItems(plan: unknown, o: { programmeDay?: number | null; approvedAt?: string | null; now?: Date } = {}): DayItem[] {
  const p = plan as PlanLike | null;
  if (!p || typeof p !== "object") return [];
  const base = { meal: null, time: null, minutes: null, text: null, note: null };
  const items: DayItem[] = [{ key: "sleep", kind: "sleep", ...base }];
  if (Array.isArray(p.medication_reminders) && p.medication_reminders.length) items.push({ key: "meds", kind: "meds", ...base });

  const days = p.diet_plan?.days;
  const today = Array.isArray(days) && days.length ? days[planDayIndex(o.approvedAt, days.length, o.now ?? new Date())] : null;
  const meal = (name: MealName, re: RegExp): DayItem | null => {
    const m = today?.meals?.find((x) => re.test(String(x.slot ?? "")));
    if (!m) return null;
    const foods = (m.items ?? []).map((i) => String(i.food ?? "").trim()).filter(Boolean).join(", ");
    return { ...base, key: `meal:${name}`, kind: "meal", meal: name, time: /^\d{1,2}:\d{2}$/.test(String(m.time ?? "")) ? String(m.time) : null, text: foods || null };
  };
  const [breakfast, lunch, dinner] = MEALS.map(([n, re]) => meal(n, re));
  if (breakfast) items.push(breakfast);
  if (lunch) items.push(lunch);

  const stage = walkStage(p, o.programmeDay);
  if (stage) items.push({ ...base, key: "walk", kind: "walk", minutes: walkMinutes(p, o.programmeDay), text: String(stage.what ?? "").trim() || null });
  if (dinner) items.push(dinner);

  // Medicines already have their own step: a habit about them would count twice.
  const medNames = (p.medication_reminders ?? []).map((m) => String(m.medicine ?? "").trim().split(/\s+/)[0].toLowerCase()).filter((w) => w.length >= 4);
  (p.daily_habits ?? [])
    .map((h, i) => ({ h, i }))
    .filter(({ h, i }) => {
      const t = String(h.habit ?? "").trim();
      return i < 10 && t && !MED_WORDS.test(t) && !medNames.some((n) => t.toLowerCase().includes(n));
    })
    .slice(0, MAX_HABITS)
    .forEach(({ h, i }) => items.push({ ...base, key: `habit:${i}`, kind: "habit", text: String(h.habit).trim(), note: String(h.when ?? "").trim() || null }));
  return items;
}

/** Each step with its status today, and the counts. "Left" = not ticked yet or only partly; a missed medicine is not "left". */
export function progress(items: DayItem[], ticks: Tick[] | null | undefined) {
  const by = new Map((ticks ?? []).filter((t) => t && typeof t.item === "string").map((t) => [t.item, t.status]));
  const withStatus = items.map((i) => ({ ...i, status: (by.get(i.key) ?? "open") as ItemStatus }));
  const count = (s: ItemStatus) => withStatus.filter((i) => i.status === s).length;
  const done = count("done");
  return {
    items: withStatus,
    total: items.length,
    done,
    partly: count("partly"),
    missed: count("missed"),
    left: withStatus.filter((i) => i.status === "open" || i.status === "partly").length,
  };
}

/** Only real keys of today's list, each once. Used to check what the AI or the app says was done. */
export function validKeys(keys: unknown, items: DayItem[]): string[] {
  if (!Array.isArray(keys)) return [];
  const today = new Set(items.map((i) => i.key));
  return [...new Set(keys.filter((k): k is string => typeof k === "string" && ITEM_KEY.test(k) && today.has(k)))];
}

// Hindi and Kannada were written by AI: a native speaker must check them before real clients use them.
const L: Record<ListLang, { sleep: string; meds: string; meal: Record<MealName, string>; walk: (n: number | null) => string }> = {
  en: { sleep: "Tell Saathi how you slept", meds: "Medicines, as your doctor prescribed", meal: { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner" },
    walk: (n) => (n ? `Walk ${n} minutes` : "Your walk") },
  hi: { sleep: "साथी को बताएँ, नींद कैसी रही", meds: "दवाइयाँ, डॉक्टर के बताए अनुसार", meal: { breakfast: "नाश्ता", lunch: "दोपहर का खाना", dinner: "रात का खाना" },
    walk: (n) => (n ? `${n} मिनट टहलना` : "टहलना") },
  kn: { sleep: "ನಿದ್ದೆ ಹೇಗಿತ್ತು ಎಂದು ಸಾಥಿಗೆ ತಿಳಿಸಿ", meds: "ಔಷಧಿ, ವೈದ್ಯರು ಹೇಳಿದಂತೆ", meal: { breakfast: "ಬೆಳಗಿನ ತಿಂಡಿ", lunch: "ಮಧ್ಯಾಹ್ನದ ಊಟ", dinner: "ರಾತ್ರಿ ಊಟ" },
    walk: (n) => (n ? `${n} ನಿಮಿಷ ನಡಿಗೆ` : "ನಡಿಗೆ") },
};

export const listLang = (l: string | null | undefined): ListLang => (l === "hi" || l === "kn" ? l : "en");

/** A step's name in the client's language. Habits keep the plan's own words. */
export function itemLabel(item: DayItem, lang: string | null | undefined): string {
  const t = L[listLang(lang)];
  if (item.kind === "sleep") return t.sleep;
  if (item.kind === "meds") return t.meds;
  if (item.kind === "walk") return t.walk(item.minutes);
  if (item.kind === "meal" && item.meal) return t.meal[item.meal];
  return item.text ?? "";
}

/** One line per step for a chat message, with the meal times: "• Lunch · 13:30". */
export function listLines(items: DayItem[], lang: string | null | undefined, mark: (i: DayItem) => string = () => "•"): string[] {
  return items.map((i) => `${mark(i)} ${itemLabel(i, lang)}${i.time ? ` · ${i.time}` : ""}`);
}

/** A step's short English name for the care team. */
function boardName(i: DayItem): string {
  if (i.kind === "sleep") return "Sleep check-in";
  if (i.kind === "meds") return "Medicines";
  if (i.kind === "walk") return i.minutes ? `Walk ${i.minutes} min` : "Walk";
  if (i.kind === "meal" && i.meal) return L.en.meal[i.meal];
  return i.text ?? "";
}

/** Today's list for the care team's Today board: how many steps are done, and which are started, missed or still open. */
export function boardSummary(items: DayItem[], ticks: Tick[] | null | undefined) {
  const p = progress(items, ticks);
  const named = (s: ItemStatus) => p.items.filter((i) => i.status === s).map(boardName);
  return { done: p.done, total: p.total, started: named("partly"), missed: named("missed"), open: named("open") };
}
export type BoardSummary = ReturnType<typeof boardSummary>;

/** Today's list as Saathi sees it: key, the plan's words and today's status, so the AI can tell what is done. */
export function listForAI(items: DayItem[], ticks: Tick[] | null | undefined): string[] {
  return progress(items, ticks).items.map((i) => {
    const what = i.kind === "meal" ? `${i.meal}${i.time ? ` at ${i.time}` : ""}${i.text ? ` (${i.text})` : ""}`
      : i.kind === "walk" ? `walk${i.minutes ? ` ${i.minutes} minutes` : ""}${i.text ? ` (${i.text})` : ""}`
      : i.kind === "meds" ? "medicines taken exactly as their doctor prescribed"
      : i.kind === "sleep" ? "tell Saathi how they slept last night"
      : `habit: ${i.text}${i.note ? ` (${i.note})` : ""}`;
    return `[${i.key}] ${what}: ${i.status}`;
  });
}
