"use client";
// Today's list: the day's small steps from the approved plan (how they slept, medicines as prescribed, meals at
// their times, the walk, a few habits), ticked off as the day goes. Sleep, medicines and the walk use the one-tap
// check-ins; meals and habits are ticked here. Saathi's evening note and report use the same ticks.
import { useState } from "react";
import { supabaseClientArea } from "@/lib/supabase-browser";
import { fill, type ClientDict } from "@/lib/client-i18n";
import type { Lang } from "@/lib/i18n";
import type { PlanDraft } from "@/lib/planner/schema";
import { daysSince } from "@/lib/planner/day";
import { dayItems, itemLabel, progress, type DayItem, type ItemStatus, type Tick } from "@/lib/saathi/checklist";
import { quickAction, tickAction } from "./actions";
import { Icon, type IconName } from "../Icon";
import { CardTitle, plain } from "./ui";

const KIND_ICON: Record<DayItem["kind"], IconName> = { sleep: "moon", meds: "pill", meal: "utensils", walk: "walk", habit: "repeat" };
type Quick = "sleep_good" | "sleep_bad" | "meds_taken" | "meds_missed" | "walk";

export function TodayCard({ lang, a, errors, plan, approvedAt, programmeDay, ticks, walkedToday, paused, onLogged }: {
  lang: Lang; a: ClientDict["app"]; errors: ClientDict["errors"]; plan: PlanDraft; approvedAt: string; programmeDay: number | null;
  ticks: Tick[]; walkedToday: number; paused: boolean; onLogged: () => void;
}) {
  const [minutes, setMinutes] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; ok: boolean } | null>(null);
  // A tick shows at once; it is dropped when the saved ticks come back from the database.
  const [shown, setShown] = useState<{ base: Tick[]; map: Record<string, ItemStatus> }>({ base: ticks, map: {} });
  const local = shown.base === ticks ? shown.map : {};

  const items = dayItems(plan, { programmeDay, approvedAt });
  const merged: Tick[] = [
    ...ticks.filter((t) => !(t.item in local)),
    ...Object.entries(local).flatMap(([item, status]) => (status === "open" ? [] : [{ item, status }])),
  ];
  const p = progress(items, merged);
  const theme = plan.diet_plan.days[daysSince(approvedAt) % plan.diet_plan.days.length]?.theme;
  const walkGoal = items.find((i) => i.kind === "walk")?.minutes ?? null;
  const failText = (e: string) => (e === "too_many" ? a.errTooMany : e === "paused" ? a.errPaused : e === "signin" ? a.errSignin : errors.generic);
  const token = async () => (await supabaseClientArea().auth.getSession()).data.session?.access_token ?? "";

  async function log(kind: Quick) {
    setBusy(true); setNote(null);
    const r = await quickAction(await token(), kind, lang, kind === "walk" ? Number(minutes) : undefined).catch(() => ({ ok: false as const, error: "bad" as const }));
    setBusy(false);
    if (r.ok) { setNote({ text: r.reply, ok: true }); setMinutes(""); onLogged(); }
    else setNote({ text: failText(r.error), ok: false });
  }

  async function toggle(item: DayItem, done: boolean) {
    setBusy(true); setNote(null);
    setShown({ base: ticks, map: { ...local, [item.key]: done ? "done" : "open" } });
    const r = await tickAction(await token(), item.key, done).catch(() => ({ ok: false as const, error: "bad" as const }));
    setBusy(false);
    if (r.ok) onLogged();
    else {
      setShown({ base: ticks, map: Object.fromEntries(Object.entries(local).filter(([k]) => k !== item.key)) });
      setNote({ text: failText(r.error), ok: false });
    }
  }

  const donePill = <span className="today-done"><Icon name="check" />{a.loggedToday}</span>;
  function actions(i: (typeof p.items)[number], label: string) {
    if (i.kind === "meal" || i.kind === "habit") {
      const done = i.status === "done";
      return (
        <button type="button" className={done ? "step-toggle is-done" : "button button-secondary step-toggle"} aria-pressed={done}
          aria-label={`${label}: ${done ? a.doneUndo : a.markDone}`} disabled={busy || paused} onClick={() => toggle(i, !done)}>
          <Icon name="check" />{done ? a.loggedToday : a.markDone}
        </button>
      );
    }
    if (i.status === "done") return donePill;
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
        <input id="walk-min" type="number" inputMode="numeric" min={0} max={300} value={minutes} onChange={(e) => setMinutes(e.target.value)} disabled={paused} />
        <button className="button button-primary" disabled={busy || paused || minutes === ""}>{a.logWalk}</button>
      </form>
    );
  }

  const share = p.total ? p.done / p.total : 0;
  return (
    <section className="card today" aria-labelledby="today-title">
      <CardTitle icon="sun"><span id="today-title">{a.listTitle}</span></CardTitle>
      <p className="card-note">{fill(a.todayDay, { n: String(daysSince(approvedAt) + 1) })}{theme && `: ${theme}`}</p>
      <div className="list-meter">
        <span className="list-meter-bar" aria-hidden="true"><span style={{ width: `${Math.round(share * 100)}%` }} /></span>
        <span className="list-meter-text" role="status">{fill(a.listProgress, { done: String(p.done), total: String(p.total) })}</span>
      </div>

      <ol className="day-list">
        {p.items.map((i) => {
          const label = itemLabel(i, lang);
          const detail = i.kind === "meal" ? i.text
            // Minutes are known only from the minutes box: a walk told to Saathi in the chat shows the plan's words instead.
            : i.kind === "walk" ? (i.status === "partly" && walkGoal && walkedToday > 0 ? fill(a.walkSoFar, { n: String(walkedToday), goal: String(walkGoal) }) : i.text)
            : i.kind === "habit" ? i.note : null;
          return (
            <li key={i.key} className={`step step-${i.status}`}>
              <span className="step-mark" aria-hidden="true"><Icon name={i.status === "done" ? "check" : KIND_ICON[i.kind]} /></span>
              <div className="step-main">
                <span className="step-label">{label}{i.time && <span className="step-time">{i.time}</span>}</span>
                {detail && <span className="step-detail">{detail}</span>}
                <div className="step-actions">{actions(i, label)}</div>
              </div>
            </li>
          );
        })}
      </ol>
      {p.total > 0 && p.done === p.total && <p className="form-done list-all-done"><Icon name="check" />{a.allDone}</p>}
      {note && <p className={note.ok ? "form-done" : "form-alert"} role={note.ok ? "status" : "alert"}>{note.text}</p>}
      <p className="hint list-hint">{a.listNote}</p>
    </section>
  );
}
