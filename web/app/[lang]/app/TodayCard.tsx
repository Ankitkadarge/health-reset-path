"use client";
// Today: this day's meals from the approved plan, and one-tap check-ins (sleep, medicines, walking).
import { useState } from "react";
import { supabaseClientArea } from "@/lib/supabase-browser";
import { fill, type ClientDict } from "@/lib/client-i18n";
import type { AppDict } from "@/lib/app-i18n";
import type { Lang } from "@/lib/i18n";
import type { PlanDraft } from "@/lib/planner/schema";
import { daysSince } from "@/lib/planner/day";
import { quickAction } from "./actions";
import { Icon } from "../Icon";
import { CardTitle, MealTimeline, plain } from "./ui";

export type TodayDone = { sleep: boolean; medication: boolean; movement: boolean };

export function TodayCard({ lang, a, areas, errors, plan, approvedAt, done, paused, onLogged }: {
  lang: Lang; a: ClientDict["app"]; areas: AppDict["areas"]; errors: ClientDict["errors"]; plan: PlanDraft; approvedAt: string;
  done: TodayDone; paused: boolean; onLogged: () => void;
}) {
  const [minutes, setMinutes] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  // Which plan day is today: day 1 is the day the plan was approved, then it repeats.
  const days = plan.diet_plan.days;
  const since = daysSince(approvedAt);
  const today = days[since % days.length];

  async function log(kind: "sleep_good" | "sleep_bad" | "meds_taken" | "meds_missed" | "walk") {
    setBusy(true); setNote("");
    const { data } = await supabaseClientArea().auth.getSession();
    const r = await quickAction(data.session?.access_token ?? "", kind, lang, kind === "walk" ? Number(minutes) : undefined);
    setBusy(false);
    if (r.ok) { setNote(r.reply); setMinutes(""); onLogged(); }
    else setNote(r.error === "too_many" ? a.errTooMany : r.error === "paused" ? a.errPaused : errors.generic);
  }

  const doneMark = <span className="today-done"><Icon name="check" />{a.loggedToday}</span>;
  return (
    <section className="card today">
      <CardTitle icon="sun">{a.todayTitle}</CardTitle>
      <p className="card-note">{fill(a.todayDay, { n: String(since + 1) })}{today?.theme && `: ${today.theme}`}</p>
      {today && <MealTimeline meals={today.meals} />}

      <h3>{a.quickTitle}</h3>
      <ul className="checkins">
        <li>
          <span className="checkin-icon"><Icon name="moon" /></span>
          <div className="checkin-main">
            <span className="checkin-label">{areas.sleep}</span>
            <div className="checkin-actions">
              {done.sleep ? doneMark : (<>
                <button className="button button-secondary" disabled={busy || paused} onClick={() => log("sleep_good")}>{plain(a.sleptWell)}</button>
                <button className="button button-secondary" disabled={busy || paused} onClick={() => log("sleep_bad")}>{plain(a.sleptBad)}</button>
              </>)}
            </div>
          </div>
        </li>
        <li>
          <span className="checkin-icon"><Icon name="pill" /></span>
          <div className="checkin-main">
            <span className="checkin-label">{areas.medication}</span>
            <div className="checkin-actions">
              {done.medication ? doneMark : (<>
                <button className="button button-secondary" disabled={busy || paused} onClick={() => log("meds_taken")}>{plain(a.medsTaken)}</button>
                <button className="button button-secondary" disabled={busy || paused} onClick={() => log("meds_missed")}>{plain(a.medsMissed)}</button>
              </>)}
            </div>
          </div>
        </li>
        <li>
          <span className="checkin-icon"><Icon name="walk" /></span>
          <form className="checkin-main" onSubmit={(e) => { e.preventDefault(); if (minutes !== "") log("walk"); }}>
            <label className="checkin-label" htmlFor="walk-min">{a.walkedLabel}</label>
            <div className="checkin-actions">
              <input id="walk-min" type="number" inputMode="numeric" min={0} max={300} value={minutes} onChange={(e) => setMinutes(e.target.value)} disabled={paused} />
              <button className="button button-primary" disabled={busy || paused || minutes === ""}>{a.logWalk}</button>
              {done.movement && doneMark}
            </div>
          </form>
        </li>
      </ul>
      {note && <p className="form-done" role="status">{note}</p>}
    </section>
  );
}
