"use client";
// "My plan isn't working": the client picks what gets in the way. The care team and the review agent take it from there;
// a clinician approves any change before the client sees it.
import { useState } from "react";
import { supabaseClientArea } from "@/lib/supabase-browser";
import type { ClientDict } from "@/lib/client-i18n";
import type { AppDict, Reason } from "@/lib/app-i18n";
import type { Lang } from "@/lib/i18n";
import { requestReviewAction } from "./actions";

const REASONS: Reason[] = ["time", "work", "family_meals", "eating_out", "travel", "social", "taste", "hunger", "cost", "health", "mood", "knowledge", "other"];

export function PlanChangeForm({ lang, app, a, errors, onClose, onSent }: {
  lang: Lang; app: AppDict; a: ClientDict["app"]; errors: ClientDict["errors"]; onClose: () => void; onSent: () => void;
}) {
  const [picked, setPicked] = useState<Reason[]>([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "done" | "error"; text: string } | null>(null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!picked.length && !note.trim()) return setMsg({ kind: "error", text: app.notWorkingPick });
    setBusy(true); setMsg(null);
    const token = (await supabaseClientArea().auth.getSession()).data.session?.access_token ?? "";
    const r = await requestReviewAction(token, picked, note.trim(), lang).catch(() => ({ ok: false as const, error: "bad" as const }));
    setBusy(false);
    if (r.ok) { setMsg({ kind: "done", text: app.notWorkingDone }); setTimeout(onSent, 2500); return; }
    if (r.error === "busy") { setMsg({ kind: "done", text: app.notWorkingBusy }); setTimeout(onSent, 2500); return; }
    setMsg({ kind: "error", text: r.error === "too_many" ? a.errTooMany : r.error === "signin" ? a.errSignin : r.error === "paused" ? a.errPaused : errors.generic });
  }

  return (
    <form className="plan-change" onSubmit={send}>
      <h3>{app.notWorkingTitle}</h3>
      <p>{app.notWorkingText}</p>
      <fieldset className="field">
        <legend>{app.notWorkingReasons}</legend>
        <div className="chip-picks">
          {REASONS.map((r) => (
            <label key={r} className="chip chip-pick">
              <input type="checkbox" checked={picked.includes(r)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, r] : p.filter((x) => x !== r)))} />
              <span>{app.reasons[r]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="field">
        <label htmlFor="change-note">{app.notWorkingNote}</label>
        <textarea id="change-note" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      {msg && <p className={msg.kind === "done" ? "form-done" : "form-alert"} role={msg.kind === "done" ? "status" : "alert"}>{msg.text}</p>}
      <div className="wizard-nav">
        <button type="button" className="button" onClick={onClose} disabled={busy}>{app.cancel}</button>
        {msg?.kind !== "done" && <button className="button button-primary" disabled={busy}>{app.notWorkingSend}</button>}
      </div>
    </form>
  );
}
