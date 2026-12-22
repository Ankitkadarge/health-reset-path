"use client";
// Today's list: the day's small steps from the approved plan (how they slept, medicines as prescribed, meals at
// their times, the walk, a few habits), ticked off as the day goes. Sleep, medicines and the walk use the one-tap
// check-ins; meals and habits are ticked here, by tapping the row. Saathi's evening note and report use the same ticks.
// The list and its count come from ClientHome, so the ring in the welcome panel always matches this card.
import { useState } from "react";
import { clientToken } from "@/lib/supabase-browser";
import { reloadIfOutOfDate, restartIfStuck } from "@/lib/app-update";
import { LIMIT, isTimedOut, withTimeLimit } from "@/lib/time-limit";
import { fill, type ClientDict } from "@/lib/client-i18n";
import type { Lang } from "@/lib/i18n";
import type { PlanDraft } from "@/lib/planner/schema";
import { daysSince } from "@/lib/planner/day";
import { itemLabel, type DayItem, type ItemStatus, type progress } from "@/lib/saathi/checklist";
import { quickAction, tickAction } from "./actions";
import { Icon, type IconName } from "../Icon";
import { CardTitle, plain } from "./ui";

const KIND_ICON: Record<DayItem["kind"], IconName> = { sleep: "moon", meds: "pill", meal: "utensils", walk: "walk", habit: "repeat" };
type Quick = "sleep_good" | "sleep_bad" | "meds_taken" | "meds_missed" | "walk";
type List = ReturnType<typeof progress>;

export function TodayCard({ lang, a, errors, plan, approvedAt, list, walkedToday, paused, cheer, onShow, onLogged }: {
  lang: Lang; a: ClientDict["app"]; errors: ClientDict["errors"]; plan: PlanDraft; approvedAt: string;
  list: List; walkedToday: number; paused: boolean; cheer: boolean;
  onShow: (key: string, status: ItemStatus | null) => void; onLogged: () => void;
}) {
  const [minutes, setMinutes] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; ok: boolean } | null>(null);
  const [popped, setPopped] = useState<string | null>(null); // the step just ticked: its tick pops in once

  const theme = plan.diet_plan.days[daysSince(approvedAt) % plan.diet_plan.days.length]?.theme;
  const walkGoal = list.items.find((i) => i.kind === "walk")?.minutes ?? null;
  const complete = list.total > 0 && list.done === list.total;
  const failText = (e: string) => (e === "too_many" ? a.errTooMany : e === "paused" ? a.errPaused : e === "signin" ? a.errSignin
    : e === "offline" ? errors.offline : errors.generic);
  // Each wait has a time limit (lib/time-limit.ts). One that never finishes restarts the page (lib/app-update.ts).
  const failed = (err: unknown) => (reloadIfOutOfDate(err) || restartIfStuck(err) ? null
    : { ok: false as const, error: isTimedOut(err) ? ("offline" as const) : ("bad" as const) });

  async function log(kind: Quick) {
    setBusy(true); setNote(null);
    const r = await clientToken()
      .then((token) => withTimeLimit(quickAction(token, kind, lang, kind === "walk" ? Number(minutes) : undefined), LIMIT.action, "request"))
      .catch(failed);
    if (!r) return; // reloading for the new version of the app, or to reconnect
    setBusy(false);
    if (r.ok) { setNote({ text: r.reply, ok: true }); setMinutes(""); onLogged(); }
    else setNote({ text: failText(r.error), ok: false });
  }

  async function toggle(item: DayItem, done: boolean) {
    setBusy(true); setNote(null);
    onShow(item.key, done ? "done" : "open");
    setPopped(done ? item.key : null);
    const r = await clientToken()
      .then((token) => withTimeLimit(tickAction(token, item.key, done), LIMIT.action, "request"))
      .catch(failed);
    if (!r) return; // reloading for the new version of the app, or to reconnect
    setBusy(false);
    if (r.ok) onLogged();
    else {
      onShow(item.key, null);
      setNote({ text: failText(r.error), ok: false });
    }
  }

  // Under the words of a step that is ticked with a check-in: its buttons, the minutes box, or "missed".
  function actions(i: List["items"][number]) {
    if (i.status === "done") return null;
    if (i.kind === "meds" && i.status === "missed") return <span className="missed-pill">{a.missedLabel}</span>;
    if (i.kind === "sleep") return (<>
      <button className="button button-secondary" disabled={busy || paused} onClick={() => log("sleep_good")}>{plain(a.sleptWell)}</button>
      <button className="button button-secondary" disabled={busy || paused} onClick={() => log("sleep_bad")}>{plain(a.sleptBad)}</button>
    </>);
    if (i.kind === "meds") return (<>
      <button className="button button-secondary" disabled={busy || paused} onClick={() => log("meds_taken")}>{plain(a.medsTaken)}</button>
      <button className="button button-secondary" disabled={busy || paused} onClick={() => log("meds_missed")}>{plain(a.medsMissed)}</button>
    </>);
    return (
      <form className="step-walk" onSubmit={(e) => { e.preventDefault(); if (minutes !== "") log("walk"); }}>
        <label htmlFor="walk-min">{a.walkedLabel}</label>
        <span className="walk-box">
          <input id="walk-min" type="number" inputMode="numeric" min={0} max={300} value={minutes}
            onChange={(e) => setMinutes(e.target.value)} disabled={paused} />
          <span aria-hidden="true">{a.minShort}</span>
        </span>
        <button className="button button-primary" disabled={busy || paused || minutes === ""}>{a.logWalk}</button>
      </form>
    );
  }

  return (
    // data-unsent: a reload for an app update waits while a check-in or tick is being saved.
    <section className={complete ? "card today is-complete" : "card today"} aria-labelledby="today-title" data-unsent={busy ? "today" : undefined}>
      <CardTitle icon="sun"><span id="today-title">{a.listTitle}</span></CardTitle>
      <p className="card-note">{fill(a.todayDay, { n: String(daysSince(approvedAt) + 1) })}{theme && `: ${theme}`}</p>
      {/* One segment per step, like the ring at the top */}
      <div className="list-meter">
        <span className="list-segments" aria-hidden="true">
          {list.items.map((i) => <span key={i.key} className={`seg-${i.status}`} />)}
        </span>
        <span className="list-meter-text" role="status">{fill(a.listProgress, { done: String(list.done), total: String(list.total) })}</span>
      </div>

      <ol className="day-list">
        {list.items.map((i) => {
          const label = itemLabel(i, lang);
          const done = i.status === "done";
          const detail = i.kind === "meal" ? i.text
            // Minutes are known only from the minutes box: a walk told to Saathi in the chat shows the plan's words instead.
            : i.kind === "walk" ? (i.status === "partly" && walkGoal && walkedToday > 0 ? fill(a.walkSoFar, { n: String(walkedToday), goal: String(walkGoal) }) : i.text)
            : i.kind === "habit" ? i.note : null;
          const words = (<>
            <span className="step-label">{label}{i.time && <span className="step-time">{i.time}</span>}</span>
            {detail && <span className="step-detail">{detail}</span>}
          </>);
          const mark = <span className="step-mark" aria-hidden="true"><Icon name={KIND_ICON[i.kind]} /></span>;
          const check = <span className="step-check" aria-hidden="true"><Icon name="check" /></span>;
          return (
            <li key={i.key} className={`step step-${i.status}${popped === i.key && done ? " pop" : ""}`}>
              {i.kind === "meal" || i.kind === "habit" ? (
                // Meals and habits: the whole row is the button. Tap again to undo.
                <button type="button" className="step-row step-toggle" aria-pressed={done} disabled={busy || paused} onClick={() => toggle(i, !done)}>
                  {mark}
                  <span className="step-main">{words}<span className="visually-hidden">{done ? a.doneUndo : a.markDone}</span></span>
                  {check}
                </button>
              ) : (
                // Sleep, medicines and the walk: their buttons or the minutes box go under the words, across the row.
                <div className="step-row">
                  {mark}
                  <div className="step-main">
                    {words}
                    {i.kind === "walk" && i.status === "partly" && walkGoal && walkedToday > 0 && (
                      <span className="walk-bar" aria-hidden="true"><span style={{ width: `${Math.min(100, Math.round((walkedToday / walkGoal) * 100))}%` }} /></span>
                    )}
                    {done && <span className="visually-hidden">{a.loggedToday}</span>}
                  </div>
                  {done ? check : <div className="step-actions">{actions(i)}</div>}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {/* Under the list, so nothing above the step just ticked moves when it appears */}
      {complete && <p className={cheer ? "list-cheer is-cheer" : "list-cheer"} role="status"><span className="list-cheer-mark"><Icon name="check" /></span><span>{a.allDone}</span></p>}
      {note && <p className={note.ok ? "form-done" : "form-alert"} role={note.ok ? "status" : "alert"}>{note.text}</p>}
      <p className="hint list-hint">{a.listNote}</p>
    </section>
  );
}
