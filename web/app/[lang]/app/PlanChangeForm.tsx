"use client";
// "My plan isn't working": the client picks what gets in the way. The care team and the review agent take it from there;
// a clinician approves any change before the client sees it.
import { useEffect, useState } from "react";
import { clientToken } from "@/lib/supabase-browser";
import { dropDraft, keepDraft, keepOnUpdate, peekDraft, reloadIfOutOfDate, restartIfStuck } from "@/lib/app-update";
import { LIMIT, isTimedOut, withTimeLimit } from "@/lib/time-limit";
import type { ClientDict } from "@/lib/client-i18n";
import type { AppDict, Reason } from "@/lib/app-i18n";
import type { Lang } from "@/lib/i18n";
import { requestReviewAction } from "./actions";

// What was picked and written when the page reloaded for an app update: put back once, for the same person only
// (lib/app-update.ts). The chat, or the Progress tab, opens this form again when there is one.
type ChangeDraft = { picked: Reason[]; note: string };

const REASONS: Reason[] = ["time", "work", "family_meals", "eating_out", "travel", "social", "taste", "hunger", "cost", "health", "mood", "knowledge", "other"];

function kept(owner: string): ChangeDraft | null {
  const d = peekDraft<ChangeDraft>("plan-change", owner);
  if (!d || !Array.isArray(d.picked) || typeof d.note !== "string") return null;
  return { picked: d.picked.filter((r) => REASONS.includes(r)), note: d.note.slice(0, 500) };
}

/** `owner`: the client's sign-up, so a kept draft only ever comes back for them. */
export function PlanChangeForm({ lang, app, a, errors, owner, onClose, onSent }: {
  lang: Lang; app: AppDict; a: ClientDict["app"]; errors: ClientDict["errors"]; owner: string; onClose: () => void; onSent: () => void;
}) {
  const [picked, setPicked] = useState<Reason[]>(() => kept(owner)?.picked ?? []);
  const [note, setNote] = useState(() => kept(owner)?.note ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "done" | "error"; text: string } | null>(null);

  useEffect(() => dropDraft("plan-change"), []);
  useEffect(() => keepOnUpdate(() => { if (picked.length || note.trim()) keepDraft("plan-change", { picked, note }, owner); }), [picked, note, owner]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!picked.length && !note.trim()) return setMsg({ kind: "error", text: app.notWorkingPick });
    setBusy(true); setMsg(null);
    // Each wait has a time limit (lib/time-limit.ts). One that never finishes restarts the page (lib/app-update.ts).
    const r = await clientToken()
      .then((token) => withTimeLimit(requestReviewAction(token, picked, note.trim(), lang), LIMIT.action, "request"))
      .catch((err: unknown) => (reloadIfOutOfDate(err) || restartIfStuck(err) ? null
        : { ok: false as const, error: isTimedOut(err) ? ("offline" as const) : ("bad" as const) }));
    if (!r) return; // reloading for the new version of the app, or to reconnect; what was picked and written is kept
    setBusy(false);
    if (r.ok) { setMsg({ kind: "done", text: app.notWorkingDone }); setTimeout(onSent, 2500); return; }
    if (r.error === "busy") { setMsg({ kind: "done", text: app.notWorkingBusy }); setTimeout(onSent, 2500); return; }
    setMsg({ kind: "error", text: r.error === "too_many" ? a.errTooMany : r.error === "signin" ? a.errSignin : r.error === "paused" ? a.errPaused : r.error === "offline" ? errors.offline : errors.generic });
  }

  return (
    // data-kept: what is picked and written here comes back after a reload for an app update. data-unsent: not while sending.
    <form className="plan-change" onSubmit={send} data-kept="" data-unsent={busy ? "change" : undefined}>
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
