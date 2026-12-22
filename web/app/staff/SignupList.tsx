"use client";
// The staff home: what needs a human (urgent first), plans waiting for a clinician, today's board, and every sign-up.
// The board shows each client's check-ins today and how much of today's list they ticked off (board-lists.ts).
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { DICTS } from "@/lib/i18n";
import { STATUS_LABEL, STATUSES, TRIGGER_LABEL, when, type Review, type Signup } from "@/lib/staff-types";
import type { Finding } from "@/lib/planner/checks";
import { StaffShell } from "./StaffShell";
import { closeAlert, type Alert } from "./client/WhatsAppPanel";
import { loadBoardLists } from "./board-lists";
import type { BoardSummary } from "@/lib/saathi/checklist";

const COND = DICTS.en.conditions as Record<string, string>;
const onBoard = (r: Signup) => r.status === "active" || r.status === "plan_approved";

export function SignupList() {
  return <StaffShell>{() => <List />}</StaffShell>;
}

function List() {
  const [rows, setRows] = useState<Signup[] | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<string>("all");

  const [alerts, setAlerts] = useState<(Alert & { signups: { name: string; phone: string } | null })[]>([]);
  const loadAlerts = useCallback(() =>
    supabaseBrowser().from("alerts").select("id, signup_id, severity, reason, message_excerpt, created_at, resolved_at, resolver_name, signups(name, phone)")
      .is("resolved_at", null).order("created_at", { ascending: false }).limit(100)
      .then(({ data }) => setAlerts(((data as unknown as typeof alerts) ?? []).sort((a, b) => (a.severity === b.severity ? 0 : a.severity === "urgent" ? -1 : 1)))), []);

  type Draft = { id: string; signup_id: string; version: number; drafted_at: string; safety_issues: Finding[] | null; review_id: string | null; signups: { name: string } | null; reviews: { trigger: Review["trigger"] } | null };
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [today, setToday] = useState<{ signup_id: string; type: string; on_plan: string }[]>([]);
  // Today's list per client: undefined while loading, null if it could not be read.
  const [lists, setLists] = useState<Record<string, BoardSummary> | null | undefined>(undefined);

  useEffect(() => {
    loadAlerts();
    const sb = supabaseBrowser();
    sb.from("plans").select("id, signup_id, version, drafted_at, safety_issues, review_id, signups(name), reviews!plans_review_id_fkey(trigger)")
      .eq("status", "draft").order("drafted_at").limit(100)
      .then(({ data }) => setDrafts((data as unknown as Draft[]) ?? []));
    // Today in India time.
    const start = new Date(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) + "T00:00:00+05:30").toISOString();
    sb.from("checkins").select("signup_id, type, on_plan").gte("created_at", start).order("created_at").limit(5000)
      .then(({ data }) => setToday((data as typeof today) ?? []));
    sb
      .from("signups")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500)
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setRows(data as Signup[]);
      });
  }, [loadAlerts]);

  useEffect(() => {
    if (!rows) return;
    let alive = true;
    loadBoardLists(rows.filter(onBoard).map((r) => r.id))
      .then((l) => { if (alive) setLists(l); }, () => { if (alive) setLists(null); });
    return () => { alive = false; };
  }, [rows]);

  if (error) return <p className="notice notice-error">{error}</p>;
  if (!rows) return <p>Loading…</p>;

  const shown = filter === "all" ? rows : rows.filter((r) => r.status === filter);
  const board = rows.filter(onBoard).map((r) => {
    const c = today.filter((x) => x.signup_id === r.id);
    const rated = c.filter((x) => x.on_plan !== "n/a");
    const colour = !rated.length ? "grey" : rated.some((x) => x.on_plan === "no") ? "red" : rated.some((x) => x.on_plan === "partly") ? "amber" : "green";
    const open = alerts.filter((a) => a.signup_id === r.id);
    const lastMeds = c.filter((x) => x.type === "medication").at(-1);
    return {
      r, colour, open,
      meals: c.filter((x) => x.type === "meal_photo" || (x.type === "free_text" && x.on_plan !== "n/a")).length,
      sleep: c.some((x) => x.type === "sleep"), walk: c.some((x) => x.type === "movement"),
      meds: lastMeds ? (lastMeds.on_plan === "no" ? "missed" : "taken") : null,
    };
  }).sort((a, b) => Number(b.r.urgent_open) - Number(a.r.urgent_open) || ["red", "amber", "grey", "green"].indexOf(a.colour) - ["red", "amber", "grey", "green"].indexOf(b.colour));
  const COLOUR_LABEL: Record<string, string> = { green: "On plan", amber: "Partly", red: "Off plan", grey: "No check-in yet" };
  const count = (s: string) => rows.filter((r) => r.status === s).length;

  return (
    <>
      <h1>Needs a human</h1>
      {alerts.length === 0 ? <p className="muted">No open alerts.</p> : (
        <ul className="alert-list">
          {alerts.map((a) => (
            <li key={a.id} className={`notice ${a.severity === "urgent" ? "notice-error" : ""}`}>
              <strong>{a.severity === "urgent" ? "URGENT: call now" : "Review"}</strong>{" "}
              <Link href={`/staff/client?id=${a.signup_id}`}>{a.signups?.name ?? "Client"}</Link> {a.signups?.phone}: {a.reason}
              {a.message_excerpt && <> · “{a.message_excerpt}”</>} <span className="muted">({when(a.created_at)})</span>{" "}
              <button className="button button-secondary" onClick={() => closeAlert(a.id).then(loadAlerts)}>Close</button>
            </li>
          ))}
        </ul>
      )}
      <h1>Waiting for a clinician</h1>
      {drafts.length === 0 ? <p className="muted">No drafts waiting.</p> : (
        <div className="table-scroll">
          <table className="staff-table">
            <thead><tr><th>Client</th><th>Version</th><th>Why</th><th>Drafted</th><th>Safety checks</th></tr></thead>
            <tbody>{drafts.map((d) => {
              const issues = d.safety_issues ?? [], blocks = issues.filter((f) => f.level === "block").length, warns = issues.length - blocks;
              return (
                <tr key={d.id}>
                  <td><Link href={`/staff/client?id=${d.signup_id}`}>{d.signups?.name ?? "Client"}</Link></td>
                  <td>{d.version}</td>
                  <td>{d.version === 1 ? "First plan" : d.reviews ? TRIGGER_LABEL[d.reviews.trigger] : "New version"}</td>
                  <td>{when(d.drafted_at)}</td>
                  <td>{blocks ? <strong className="text-danger">{blocks} blocking</strong> : "OK"}{warns ? ` · ${warns} to check` : ""}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      )}

      <h1>Today</h1>
      {board.length === 0 ? <p className="muted">No clients with an approved plan yet.</p> : (
        <div className="table-scroll">
          <table className="staff-table">
            <thead><tr><th>Client</th><th>Today</th><th>{"Today's list"}</th><th>Meals</th><th>Sleep</th><th>Medicines</th><th>Walking</th><th>Last message</th><th>Open alerts</th></tr></thead>
            <tbody>{board.map((b) => (
              <tr key={b.r.id}>
                <td><Link href={`/staff/client?id=${b.r.id}`}>{b.r.name}</Link></td>
                <td className="board-counts"><span className={`dot dot-${b.colour}`} aria-hidden="true" />{COLOUR_LABEL[b.colour]}</td>
                <td className="board-list"><ListCell lists={lists} id={b.r.id} /></td>
                <td>{b.meals || "—"}</td>
                <td>{b.sleep ? "✓" : "—"}</td>
                <td>{b.meds === "missed" ? <strong className="text-danger">Missed</strong> : b.meds ? "✓" : "—"}</td>
                <td>{b.walk ? "✓" : "—"}</td>
                <td>{b.r.last_client_message_at ? when(b.r.last_client_message_at) : "never"}</td>
                <td>{b.open.length ? <strong className={b.open.some((a) => a.severity === "urgent") ? "text-danger" : undefined}>{b.open.some((a) => a.severity === "urgent") ? "URGENT · " : ""}{b.open.length}</strong> : "—"}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}

      <div className="list-head">
        <h1>Sign-ups</h1>
        {/* data-kept: only a filter, so a reload for an app update loses nothing that matters. */}
        <label className="inline-field" data-kept="">
          Show{" "}
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All ({rows.length})</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{STATUS_LABEL[s]} ({count(s)})</option>
            ))}
          </select>
        </label>
      </div>
      {shown.length === 0 ? (
        <p className="notice">No sign-ups here yet. New enrolments from the website appear here.</p>
      ) : (
        <div className="table-scroll">
          <table className="staff-table">
            <thead>
              <tr><th>Name</th><th>Signed up</th><th>Phone</th><th>Lang</th><th>Age</th><th>Conditions</th><th>Report</th><th>Status</th></tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id}>
                  <td><Link href={`/staff/client?id=${r.id}`}>{r.name}</Link></td>
                  <td>{when(r.created_at)}</td>
                  <td>{r.phone}</td>
                  <td>{r.language}</td>
                  <td>{r.age}</td>
                  <td>{r.conditions.map((c) => (c === "other" ? r.other_condition || COND.other : COND[c] ?? c)).join(", ")}</td>
                  <td>{r.report_path ? "Yes" : "—"}</td>
                  <td><span className={`pill pill-${r.status}`}>{STATUS_LABEL[r.status]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

/** One client's list today: a short bar and "3 of 9", then what was missed, started or is still open. */
function ListCell({ lists, id }: { lists: Record<string, BoardSummary> | null | undefined; id: string }) {
  if (lists === undefined) return <span className="muted">Loading…</span>;
  if (lists === null) return <span className="muted">Could not load</span>;
  const s = lists[id];
  if (!s) return <>—</>;
  const ticked = s.done + s.started.length + s.missed.length > 0;
  return (
    <>
      <span className="board-meter-row">
        <span className="board-meter" aria-hidden="true"><span style={{ width: `${s.total ? Math.round((s.done / s.total) * 100) : 0}%` }} /></span>
        {s.done} of {s.total}{s.total > 0 && s.done === s.total ? ", all done" : ""}
      </span>
      {s.missed.length > 0 && <strong className="board-note text-danger">Missed: {s.missed.join(", ")}</strong>}
      {s.started.length > 0 && <span className="board-note">Started: {s.started.join(", ")}</span>}
      {!ticked ? <span className="board-note muted">Nothing ticked yet</span>
        : s.open.length > 0 && <span className="board-note muted">Still open: {s.open.join(", ")}</span>}
    </>
  );
}
