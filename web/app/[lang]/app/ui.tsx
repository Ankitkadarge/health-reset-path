// Small pieces the client app's tabs share: card titles with an icon, the meal timeline,
// the daily habits list and the ring of today's steps in the welcome panel.
import type { ReactNode } from "react";
import type { PlanDraft } from "@/lib/planner/schema";
import type { ItemStatus } from "@/lib/saathi/checklist";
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

// Today at a glance: one segment for each step on today's list, in the order of the day. Done steps fill
// orange, started ones light orange, and when every step is done the whole ring turns green with a tick.
// It is the button to the Today tab; its label reads the count out, so the drawing is hidden.
export function TodayRing({ statuses, label, ariaLabel, cheer, onOpen }: {
  statuses: ItemStatus[]; label: string; ariaLabel: string; cheer: boolean; onOpen: () => void;
}) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const n = Math.max(1, statuses.length);
  const gap = n > 1 ? 3.2 : 0; // along the circle, in the drawing's units
  const seg = c / n - gap;
  const done = statuses.filter((s) => s === "done").length;
  const complete = statuses.length > 0 && done === statuses.length;
  return (
    <button type="button" className={`ring today-ring${complete ? " is-complete" : ""}${cheer ? " is-cheer" : ""}`} onClick={onOpen} aria-label={ariaLabel}>
      <svg viewBox="0 0 80 80" aria-hidden="true">
        {(statuses.length ? statuses : (["open"] as ItemStatus[])).map((s, i) => (
          <circle key={i} className={`seg seg-${s}`} cx="40" cy="40" r={r}
            strokeDasharray={`${seg.toFixed(2)} ${(c - seg).toFixed(2)}`} strokeDashoffset={(-(i * (seg + gap) + gap / 2)).toFixed(2)} />
        ))}
      </svg>
      <span className="ring-label" aria-hidden="true">{label}</span>
      <span className="ring-day" aria-hidden="true">{complete ? <Icon name="check" /> : `${done}/${statuses.length}`}</span>
    </button>
  );
}
