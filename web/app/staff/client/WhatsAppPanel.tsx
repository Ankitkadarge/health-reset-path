"use client";
// One client's life with Saathi: alerts, check-ins (with the reasons behind missed steps) and the chat.
// (The WhatsApp welcome is only offered when WhatsApp is connected; the web app gets its welcome from the database.)
import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { RELOAD_BY_HAND, when, type Signup } from "@/lib/staff-types";
import { sendWelcomeAction } from "../actions";
import { reloadIfSafe } from "@/lib/app-update";

type Msg = { id: number; direction: "in" | "out"; body: string; kind: string | null; created_at: string };
type Checkin = { id: number; type: string; raw_message: string | null; had_photo: boolean; on_plan: string; notes: string | null; barrier: string | null; barrier_detail: string | null; created_at: string };
export type Alert = { id: number; signup_id: string; severity: "urgent" | "review"; reason: string; message_excerpt: string | null; created_at: string; resolved_at: string | null; resolver_name: string | null };

export async function closeAlert(id: number) {
  return supabaseBrowser().from("alerts").update({ resolved_at: new Date().toISOString() }).eq("id", id);
}

export function WhatsAppPanel({ signup, hasApproved, onChange }: { signup: Signup & { welcome_sent_at?: string | null; welcome_error?: string | null }; hasApproved: boolean; onChange: () => void }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [checkins, setCheckins] = useState<Checkin[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const sb = supabaseBrowser();
    const [m, c, a] = await Promise.all([
      // Same instant for a message and its reply: the id keeps them in the order they were saved.
      sb.from("messages").select("id, direction, body, kind, created_at").eq("signup_id", signup.id).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(50),
      sb.from("checkins").select("id, type, raw_message, had_photo, on_plan, notes, barrier, barrier_detail, created_at").eq("signup_id", signup.id).order("created_at", { ascending: false }).limit(30),
      sb.from("alerts").select("id, signup_id, severity, reason, message_excerpt, created_at, resolved_at, resolver_name").eq("signup_id", signup.id).order("created_at", { ascending: false }).limit(30),
    ]);
    setMsgs(((m.data as Msg[]) ?? []).reverse());
    setCheckins((c.data as Checkin[]) ?? []);
    setAlerts((a.data as Alert[]) ?? []);
  }, [signup.id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data from the database on open
    load();
  }, [load]);

  async function welcome() {
    setBusy(true); setNote("");
    const { data } = await supabaseBrowser().auth.getSession();
    const r = await sendWelcomeAction(data.session?.access_token ?? "", signup.id).catch((err: unknown) => {
      const update = reloadIfSafe(err, "welcome");
      return update === "reloading" ? null
        : { ok: false as const, error: update === "by-hand" ? RELOAD_BY_HAND : "The welcome did not send. Reload this page and try again." };
    });
    if (!r) return; // this page is an older version of the app: reloading
    setBusy(false);
    setNote(r.ok ? r.note : r.error);
    load(); onChange();
  }

  async function close(id: number) {
    const { error } = await closeAlert(id);
    setNote(error ? error.message : "Alert closed.");
    load(); onChange();
  }

  const open = alerts.filter((a) => !a.resolved_at);
  return (
    <section className="staff-card">
      <h2>Saathi: chat and check-ins</h2>

      {open.map((a) => (
        <div key={a.id} className={`notice ${a.severity === "urgent" ? "notice-error" : ""}`} role="alert">
          <strong>{a.severity === "urgent" ? "URGENT" : "Please review"}:</strong> {a.reason}
          {a.message_excerpt && <> · “{a.message_excerpt}”</>} <span className="muted">({when(a.created_at)})</span>
          {a.severity === "urgent" && <p>Call the client now. Saathi has paused normal coaching until this alert is closed.</p>}
          <div><button className="button button-secondary" onClick={() => close(a.id)}>Close alert (I have handled it)</button></div>
        </div>
      ))}

      {process.env.NEXT_PUBLIC_WHATSAPP_ENABLED === "1" && (<div className="row">
        <span>
          Welcome message: <strong>{signup.welcome_status === "sent" ? `sent ${signup.welcome_sent_at ? when(signup.welcome_sent_at) : ""}` : signup.welcome_status === "failed" ? "not sent" : "not sent yet"}</strong>
          {signup.welcome_status === "failed" && signup.welcome_error && <span className="muted"> ({signup.welcome_error})</span>}
        </span>
        {hasApproved && signup.status !== "opted_out" && (
          <button className="button button-secondary" disabled={busy} onClick={welcome} data-unsent={busy ? "welcome" : undefined}>
            {busy ? "Sending…" : signup.welcome_status === "sent" ? "Send welcome again" : "Send welcome on WhatsApp"}
          </button>
        )}
      </div>)}
      {!hasApproved && <p className="muted">Saathi starts coaching once a clinician approves a plan. Until then the client gets a fixed “your plan is being prepared” reply (red flags are still checked).</p>}
      {note && <p className="notice" role="status">{note}</p>}

      <h3>Check-ins</h3>
      {checkins.length === 0 ? <p className="muted">None yet.</p> : (
        <table className="table">
          <thead><tr><th>When</th><th>Type</th><th>On plan</th><th>Saathi’s note</th><th>What got in the way</th></tr></thead>
          <tbody>{checkins.map((c) => (
            <tr key={c.id}><td>{when(c.created_at)}</td><td>{c.type.replace("_", " ")}{c.had_photo && " 📷"}</td><td><span className={`pill pill-onplan-${c.on_plan}`}>{c.on_plan}</span></td><td>{c.notes}</td>
              <td>{c.barrier ? <><span className="pill">{c.barrier.replace("_", " ")}</span>{c.barrier_detail && <> {c.barrier_detail}</>}</> : ""}</td></tr>
          ))}</tbody>
        </table>
      )}

      <h3>Chat</h3>
      {msgs.length === 0 ? <p className="muted">No messages yet.</p> : (
        <ol className="wa-log">
          {msgs.map((m) => (
            <li key={m.id} className={m.direction === "in" ? "wa-in" : "wa-out"}>
              <span className="muted">{m.direction === "in" ? signup.name : "Saathi"} · {when(m.created_at)}{m.kind && m.direction === "out" && m.kind !== "coaching" ? ` · ${m.kind}` : ""}</span>
              <p>{m.body}</p>
            </li>
          ))}
        </ol>
      )}
      {alerts.some((a) => a.resolved_at) && (
        <details>
          <summary>Closed alerts</summary>
          <ul>{alerts.filter((a) => a.resolved_at).map((a) => <li key={a.id}>{a.severity}: {a.reason} · closed by {a.resolver_name} {a.resolved_at && when(a.resolved_at)}</li>)}</ul>
        </details>
      )}
    </section>
  );
}
