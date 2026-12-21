// Small pieces the client app's tabs share: card titles with an icon, the meal timeline,
// the daily habits list and the programme ring in the welcome panel.
import type { ReactNode } from "react";
import type { PlanDraft } from "@/lib/planner/schema";
import { Icon, type IconName } from "../Icon";

// Some labels start with an emoji, for places that have no icon. The app draws a line icon
// beside them instead, so it shows the words alone.
const LEADING_EMOJI = new RegExp("^\\p{Extended_Pictographic}\\uFE0F?\\s*", "u");
export const plain = (label: string) => label.replace(LEADING_EMOJI, "");

export function CardTitle({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <h2 className="card-title">
      <span className="card-icon"><Icon name={icon} /></span>
      <span>{children}</span>
    </h2>
  );
}

type Meal = PlanDraft["diet_plan"]["days"][number]["meals"][number];

// One day's meals, top to bottom by time: the time on the left, then what to eat.
export function MealTimeline({ meals, notes = false }: { meals: Meal[]; notes?: boolean }) {
  return (
    <ol className="meal-timeline">
      {meals.map((m, i) => (
        <li key={i}>
          <span className="meal-time">{m.time}</span>
          <div className="meal-body">
            <strong className="meal-slot">{m.slot}</strong>
            <span className="meal-items">{m.items.map((it) => `${it.food} (${it.portion})`).join(", ")}</span>
            {notes && m.note && <em className="meal-note">{m.note}</em>}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function HabitList({ habits }: { habits: PlanDraft["daily_habits"] }) {
  return (
    <ul className="habit-list">
      {habits.map((h, i) => (
        <li key={i}>
          <strong>{h.habit}</strong> <span className="habit-when">{h.when}</span>
          <span className="habit-how">{h.how}</span>
        </li>
      ))}
    </ul>
  );
}

// How far through the programme the client is: a ring that fills over the months, with
// today's day number in the middle. The words beside it say the same, so screen readers skip it.
export function ProgrammeRing({ day, total, label }: { day: number; total: number; label: string }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const share = Math.min(1, Math.max(0, day / Math.max(1, total)));
  return (
    <div className="ring" aria-hidden="true">
      <svg viewBox="0 0 80 80">
        <circle className="ring-track" cx="40" cy="40" r={r} />
        <circle className="ring-fill" cx="40" cy="40" r={r} strokeDasharray={`${(share * c).toFixed(1)} ${c.toFixed(1)}`} />
      </svg>
      <span className="ring-label">{label}</span>
      <span className="ring-day">{day}</span>
    </div>
  );
}

// Days from the start of the programme to its end, e.g. about 182 for 6 months.
export function programmeDays(startIso: string, months: number) {
  const start = new Date(startIso);
  const end = new Date(start);
  end.setMonth(end.getMonth() + months);
  return Math.round((end.getTime() - start.getTime()) / 86_400_000);
}
