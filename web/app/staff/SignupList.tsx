"use client";
// List of everyone who signed up, newest first.
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { DICTS } from "@/lib/i18n";
import { STATUS_LABEL, STATUSES, when, type Signup } from "@/lib/staff-types";
import { StaffShell } from "./StaffShell";
import { closeAlert, type Alert } from "./client/WhatsAppPanel";

const COND = DICTS.en.conditions as Record<string, string>;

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

  useEffect(() => {
    loadAlerts();
    supabaseBrowser()
      .from("signups")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500)
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setRows(data as Signup[]);
      });
  }, [loadAlerts]);

  if (error) return <p className="notice notice-error">{error}</p>;
  if (!rows) return <p>Loading…</p>;

  const shown = filter === "all" ? rows : rows.filter((r) => r.status === filter);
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
      <div className="list-head">
        <h1>Sign-ups</h1>
        <label className="inline-field">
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
        <p className="notice">No sign-ups here yet. New sign-ups from the website appear here.</p>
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
