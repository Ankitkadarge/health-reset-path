"use client";
// Today: this day's meals from the approved plan, and one-tap check-ins (sleep, medicines, walking).
import { useState } from "react";
import { supabaseClientArea } from "@/lib/supabase-browser";
import { fill, type ClientDict } from "@/lib/client-i18n";
import type { Lang } from "@/lib/i18n";
import type { PlanDraft } from "@/lib/planner/schema";
import { quickAction } from "./actions";

export type TodayDone = { sleep: boolean; medication: boolean; movement: boolean };

export function TodayCard({ lang, a, errors, plan, approvedAt, done, paused, onLogged }: {
  lang: Lang; a: ClientDict["app"]; errors: ClientDict["errors"]; plan: PlanDraft; approvedAt: string;
  done: TodayDone; paused: boolean; onLogged: () => void;
}) {
  const [minutes, setMinutes] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  // Which plan day is today: day 1 is the day the plan was approved, then it repeats.
  const days = plan.diet_plan.days;
  const ist = (d: Date) => new Date(d.toLocaleString("en-US", { timeZone: "Asia/Kolkata" })).setHours(0, 0, 0, 0);
  const since = Math.max(0, Math.round((ist(new Date()) - ist(new Date(approvedAt))) / 86_400_000));
  const today = days[since % days.length];

  async function log(kind: "sleep_good" | "sleep_bad" | "meds_taken" | "meds_missed" | "walk") {
    setBusy(true); setNote("");
    const { data } = await supabaseClientArea().auth.getSession();
    const r = await quickAction(data.session?.access_token ?? "", kind, lang, kind === "walk" ? Number(minutes) : undefined);
    setBusy(false);
    if (r.ok) { setNote(r.reply); setMinutes(""); onLogged(); }
    else setNote(r.error === "too_many" ? a.errTooMany : r.error === "paused" ? a.errPaused : errors.generic);
  }

  const doneMark = (icon: string) => <span className="today-done">{icon} ✓ {a.loggedToday}</span>;
  return (
    <section className="card today">
      <h2>{a.todayTitle}</h2>
      <p className="card-note">{fill(a.todayDay, { n: String(since + 1) })}{today?.theme && `: ${today.theme}`}</p>
      {today && (
        <ul className="meal-list">
          {today.meals.map((m, i) => (
            <li key={i}><strong>{m.time} {m.slot}:</strong> {m.items.map((it) => `${it.food} (${it.portion})`).join(", ")}</li>
          ))}
        </ul>
      )}

      <h3>{a.quickTitle}</h3>
      <div className="quick-row">
        {done.sleep ? doneMark("😴") : (<>
          <button className="button button-secondary" disabled={busy || paused} onClick={() => log("sleep_good")}>{a.sleptWell}</button>
          <button className="button button-secondary" disabled={busy || paused} onClick={() => log("sleep_bad")}>{a.sleptBad}</button>
        </>)}
      </div>
      <div className="quick-row">
        {done.medication ? doneMark("💊") : (<>
          <button className="button button-secondary" disabled={busy || paused} onClick={() => log("meds_taken")}>{a.medsTaken}</button>
          <button className="button button-secondary" disabled={busy || paused} onClick={() => log("meds_missed")}>{a.medsMissed}</button>
        </>)}
      </div>
      <form className="quick-row" onSubmit={(e) => { e.preventDefault(); if (minutes !== "") log("walk"); }}>
        <label htmlFor="walk-min">{a.walkedLabel}{done.movement && <> {doneMark("🚶")}</>}</label>
        <input id="walk-min" type="number" inputMode="numeric" min={0} max={300} value={minutes} onChange={(e) => setMinutes(e.target.value)} disabled={paused} />
        <button className="button button-primary" disabled={busy || paused || minutes === ""}>{a.logWalk}</button>
      </form>
      {note && <p className="form-done" role="status">{note}</p>}
    </section>
  );
}
