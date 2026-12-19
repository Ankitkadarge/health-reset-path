"use client";
// List of everyone who signed up, newest first.
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { DICTS } from "@/lib/i18n";
import { STATUS_LABEL, STATUSES, when, type Signup } from "@/lib/staff-types";
import { StaffShell } from "./StaffShell";

const COND = DICTS.en.conditions as Record<string, string>;

export function SignupList() {
  return <StaffShell>{() => <List />}</StaffShell>;
}

function List() {
  const [rows, setRows] = useState<Signup[] | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    supabaseBrowser()
      .from("signups")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500)
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setRows(data as Signup[]);
      });
  }, []);

  if (error) return <p className="notice notice-error">{error}</p>;
  if (!rows) return <p>Loading…</p>;

  const shown = filter === "all" ? rows : rows.filter((r) => r.status === filter);
  const count = (s: string) => rows.filter((r) => r.status === s).length;

  return (
    <>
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
