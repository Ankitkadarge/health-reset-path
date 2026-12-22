"use client";
// One client: sign-up details, chat and check-ins, progress reviews, full intake, AI plan drafts and clinician approval.
import { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { DICTS } from "@/lib/i18n";
import { RELOAD_BY_HAND, REVIEW_STATUS_LABEL, STATUS_LABEL, STATUSES, TRIGGER_LABEL, when, type Me, type Plan, type Review, type Signup } from "@/lib/staff-types";
import { StaffShell } from "../StaffShell";
import { draftPlanAction, runReviewAction } from "../actions";
import { reloadIfSafe, startSave } from "@/lib/app-update";
import { PlanView } from "./PlanView";
import { AccountLink } from "./AccountLink";
import { WhatsAppPanel } from "./WhatsAppPanel";

const COND = DICTS.en.conditions as Record<string, string>;

export function ClientView() {
  const id = useSearchParams().get("id") ?? "";
  return <StaffShell>{(me, session) => <Client id={id} me={me} session={session} />}</StaffShell>;
}

type Data = { signup: Signup; profile: Record<string, unknown> | null; plans: Plan[]; reviews: Review[] };

function Client({ id, me, session }: { id: string; me: Me; session: Session }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const sb = supabaseBrowser();
    const [s, i, p, r] = await Promise.all([
      sb.from("signups").select("*").eq("id", id).maybeSingle(),
      sb.from("intakes").select("profile").eq("signup_id", id).maybeSingle(),
      sb.from("plans").select("*").eq("signup_id", id).order("version", { ascending: false }),
      sb.from("reviews").select("*").eq("signup_id", id).order("created_at", { ascending: false }).limit(20),
    ]);
    if (s.error || !s.data) return setError(s.error?.message ?? "This client was not found. They may have been deleted.");
    setData({ signup: s.data as Signup, profile: (i.data?.profile as Record<string, unknown>) ?? null, plans: (p.data as Plan[]) ?? [], reviews: (r.data as Review[]) ?? [] });
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data from the database on open
    load();
  }, [load]);

  if (error) return <p className="notice notice-error">{error} <Link href="/staff">Back to the list</Link></p>;
  if (!data) return <p>Loading…</p>;

  return (
    <>
      <p><Link href="/staff">← All sign-ups</Link></p>
      <Details signup={data.signup} onChange={load} />
      <AccountLink signupId={data.signup.id} />
      <WhatsAppPanel signup={data.signup} hasApproved={data.plans.some((p) => p.status === "approved")} onChange={load} />
      <Reviews signup={data.signup} reviews={data.reviews} plans={data.plans} session={session} onChange={load} />
      <Plans signup={data.signup} hasIntake={!!data.profile} plans={data.plans} reviews={data.reviews} me={me} session={session} onChange={load} />
      <Intake signup={data.signup} profile={data.profile} onSaved={load} />
    </>
  );
}

/* ---------- Sign-up details ---------- */

function Details({ signup: s, onChange }: { signup: Signup; onChange: () => void }) {
  const [msg, setMsg] = useState("");
  const router = useRouter();
  const sb = supabaseBrowser();

  async function setStatus(status: string) {
    const { error } = await sb.from("signups").update({ status }).eq("id", s.id);
    setMsg(error ? error.message : "Status saved.");
    onChange();
  }

  async function openReport() {
    if (!s.report_path) return;
    const { data, error } = await sb.storage.from("reports").createSignedUrl(s.report_path, 120);
    if (error || !data) return setMsg(error?.message ?? "Could not open the report.");
    window.open(data.signedUrl, "_blank", "noopener");
  }

  async function remove() {
    if (!window.confirm(`Delete ${s.name} and everything about them (sign-up, report, intake, plans)? This cannot be undone.`)) return;
    if (s.report_path) await sb.storage.from("reports").remove([s.report_path]);
    const { error } = await sb.from("signups").delete().eq("id", s.id);
    if (error) return setMsg(error.message);
    router.push("/staff");
  }

  return (
    <section className="staff-card">
      <h1>{s.name}</h1>
      {s.deletion_requested_at && (
        <p className="notice notice-error" role="alert">The client asked to delete their data on {when(s.deletion_requested_at)}. Delete this client below once anything you must legally keep is handled.</p>
      )}
      <dl className="facts">
        <dt>Phone</dt><dd>{s.phone}</dd>
        <dt>Language</dt><dd>{s.language}</dd>
        <dt>Age</dt><dd>{s.age}</dd>
        <dt>Conditions</dt><dd>{s.conditions.map((c) => (c === "other" ? s.other_condition || COND.other : COND[c] ?? c)).join(", ")}</dd>
        <dt>Signed up</dt><dd>{when(s.created_at)}</dd>
        <dt>Consent</dt><dd>{when(s.consent_at)} (text {s.consent_text_version})</dd>
        <dt>Blood report</dt>
        <dd>{s.report_path ? <button className="link-button" onClick={openReport}>Open report</button> : "None uploaded"}</dd>
      </dl>
      <div className="row">
        {/* data-kept: a new status is saved at once, so a reload for an app update loses nothing here. */}
        <label className="inline-field" data-kept="">
          Status{" "}
          <select value={s.status} onChange={(e) => setStatus(e.target.value)}>
            {STATUSES.map((st) => <option key={st} value={st}>{STATUS_LABEL[st]}</option>)}
          </select>
        </label>
        <button className="button button-danger" onClick={remove}>Delete client (DELETE request)</button>
      </div>
      {msg && <p className="notice" role="status">{msg}</p>}
    </section>
  );
}

/* ---------- Full intake ---------- */

type F = { key: string; label: string; kind?: "number" | "lines" | "area" | "time" | "date" | "select"; options?: string[]; hint?: string };

const SECTIONS: { title: string; fields: F[] }[] = [
  { title: "Basics", fields: [
    { key: "sex", label: "Sex", kind: "select", options: ["", "female", "male", "other"] },
    { key: "height_cm", label: "Height (cm)", kind: "number" },
    { key: "weight_kg", label: "Weight (kg)", kind: "number" },
    { key: "waist_cm", label: "Waist (cm)", kind: "number" },
    { key: "bp", label: "Blood pressure", hint: "e.g. 138/88" },
    { key: "programme_months", label: "Programme (months)", kind: "select", options: ["3", "6", "12"] },
  ]},
  { title: "Conditions and medicines", fields: [
    { key: "conditions", label: "Conditions", kind: "lines", hint: "One per line, with how long, e.g. type 2 diabetes (10 yrs)" },
    { key: "medications", label: "Medicines exactly as prescribed", kind: "lines", hint: "One per line: name, dose, timing" },
    { key: "allergies", label: "Allergies or foods to avoid" },
    { key: "history", label: "Health history", kind: "area", hint: "Since when, past illnesses or operations, other problems" },
  ]},
  { title: "Blood work", fields: [
    { key: "labs.date", label: "Test date", kind: "date" },
    { key: "labs.hba1c_pct", label: "HbA1c (%)", kind: "number" },
    { key: "labs.fasting_glucose_mgdl", label: "Fasting glucose (mg/dL)", kind: "number" },
    { key: "labs.tsh_miu_l", label: "TSH (mIU/L)", kind: "number" },
    { key: "labs.ldl_mgdl", label: "LDL (mg/dL)", kind: "number" },
    { key: "labs.hdl_mgdl", label: "HDL (mg/dL)", kind: "number" },
    { key: "labs.triglycerides_mgdl", label: "Triglycerides (mg/dL)", kind: "number" },
    { key: "labs.creatinine_mgdl", label: "Creatinine (mg/dL)", kind: "number" },
    { key: "labs.egfr", label: "eGFR", kind: "number" },
  ]},
  { title: "Daily life", fields: [
    { key: "lifestyle.wake", label: "Wakes up", kind: "time" },
    { key: "lifestyle.sleep", label: "Sleeps", kind: "time" },
    { key: "lifestyle.region", label: "Region / cuisine", hint: "e.g. North Indian, Karnataka" },
    { key: "lifestyle.diet_type", label: "Diet", kind: "select", options: ["", "vegetarian", "eggetarian", "non-vegetarian", "vegan", "jain"] },
    { key: "lifestyle.diet", label: "Typical meals", kind: "area", hint: "What they eat at each meal, tea and snacks" },
    { key: "lifestyle.activity", label: "Activity now", hint: "e.g. sedentary, 2,000 steps" },
    { key: "lifestyle.work", label: "Work", hint: "e.g. shop owner, sits 9 hours" },
    { key: "lifestyle.time_available_min_per_day", label: "Minutes a day for activity", kind: "number" },
    { key: "lifestyle.smoking", label: "Smoking", kind: "select", options: ["", "no", "yes", "quit"] },
    { key: "lifestyle.alcohol", label: "Alcohol", kind: "select", options: ["", "no", "sometimes", "regularly"] },
    { key: "goals", label: "The client's own goal", kind: "area", hint: "In their words, e.g. walk to the temple without getting tired" },
    { key: "notes", label: "Other notes for the planner", kind: "area", hint: "Budget, family meals, fasting days, travel" },
  ]},
];

const get = (o: Record<string, unknown> | null, path: string): unknown =>
  path.split(".").reduce<unknown>((v, k) => (v && typeof v === "object" ? (v as Record<string, unknown>)[k] : undefined), o);

function toForm(profile: Record<string, unknown> | null, s: Signup): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of SECTIONS.flatMap((x) => x.fields)) {
    const v = get(profile, f.key);
    out[f.key] = Array.isArray(v) ? v.join("\n") : v == null ? "" : String(v);
  }
  if (!profile) {
    out.conditions = s.conditions.map((c) => (c === "other" ? s.other_condition || "" : COND[c] ?? c)).filter(Boolean).join("\n");
    out.programme_months = "6";
  }
  return out;
}

// Only the first name goes to the AI: it does not need the full name or phone number.
function toProfile(form: Record<string, string>, s: Signup): Record<string, unknown> {
  const p: Record<string, unknown> = { name: s.name.trim().split(/\s+/)[0], age: s.age, language: s.language };
  for (const f of SECTIONS.flatMap((x) => x.fields)) {
    const raw = (form[f.key] ?? "").trim();
    if (!raw) continue;
    const value =
      f.kind === "lines" ? raw.split("\n").map((l) => l.trim()).filter(Boolean)
      : f.kind === "number" || f.key === "programme_months" ? Number(raw)
      : raw;
    if (typeof value === "number" && !Number.isFinite(value)) continue;
    const parts = f.key.split(".");
    let o = p;
    for (const k of parts.slice(0, -1)) o = (o[k] ??= {}) as Record<string, unknown>;
    o[parts.at(-1)!] = value;
  }
  return p;
}

function Intake({ signup, profile, onSaved }: { signup: Signup; profile: Record<string, unknown> | null; onSaved: () => void }) {
  const [form, setForm] = useState(() => toForm(profile, signup));
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const saved = startSave(e.currentTarget); // once saved, these changes no longer stop a reload for an app update
    setSaving(true);
    const sb = supabaseBrowser();
    const { data: who } = await sb.rpc("whoami");
    const { error } = await sb.from("intakes").upsert({
      signup_id: signup.id,
      profile: toProfile(form, signup),
      updated_by: (who as { id: string }[] | null)?.[0]?.id ?? null,
      updated_at: new Date().toISOString(),
    });
    if (!error && (signup.status === "new" || signup.status === "welcomed"))
      await sb.from("signups").update({ status: "in_intake" }).eq("id", signup.id);
    setSaving(false);
    setMsg(error ? error.message : "Intake saved.");
    if (!error) { saved(); onSaved(); }
  }

  return (
    <section className="staff-card">
      <h2>Full intake</h2>
      <p className="muted">Fill this in during the call with the client. The planner uses only what is here.</p>
      <form onSubmit={save} data-unsent={saving ? "intake" : undefined}>
        {SECTIONS.map((sec) => (
          <fieldset key={sec.title} className="intake-section">
            <legend>{sec.title}</legend>
            <div className="intake-grid">
              {sec.fields.map((f) => {
                const id = `f-${f.key}`;
                const set = (v: string) => setForm((x) => ({ ...x, [f.key]: v }));
                const wide = f.kind === "lines" || f.kind === "area";
                return (
                  <div key={f.key} className={`field${wide ? " field-wide" : ""}`}>
                    <label htmlFor={id}>{f.label}</label>
                    {f.kind === "select" ? (
                      <select id={id} value={form[f.key]} onChange={(e) => set(e.target.value)}>
                        {f.options!.map((o) => <option key={o} value={o}>{o || "—"}</option>)}
                      </select>
                    ) : wide ? (
                      <textarea id={id} rows={f.kind === "area" ? 4 : 3} value={form[f.key]} onChange={(e) => set(e.target.value)} />
                    ) : (
                      <input id={id} type={f.kind === "number" ? "text" : f.kind ?? "text"} inputMode={f.kind === "number" ? "decimal" : undefined}
                        value={form[f.key]} onChange={(e) => set(e.target.value)} />
                    )}
                    {f.hint && <p className="hint">{f.hint}</p>}
                  </div>
                );
              })}
            </div>
          </fieldset>
        ))}
        <button className="button button-primary" disabled={saving}>{saving ? "Saving…" : "Save intake"}</button>
        {msg && <p className="notice" role="status">{msg}</p>}
      </form>
    </section>
  );
}

/* ---------- Plans ---------- */

function Plans({ signup, hasIntake, plans, reviews, me, session, onChange }: {
  signup: Signup; hasIntake: boolean; plans: Plan[]; reviews: Review[]; me: Me; session: Session; onChange: () => void;
}) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  const openDraft = plans.some((p) => p.status === "draft");

  function draft() {
    setMsg("");
    start(async () => {
      const { data } = await supabaseBrowser().auth.getSession();
      try {
        const res = await draftPlanAction(data.session?.access_token ?? session.access_token, signup.id);
        if (!res.ok) setMsg(res.error);
      } catch (err) {
        const update = reloadIfSafe(err, "draft");
        if (update === "reloading") return; // this page is an older version of the app: reloading
        // Otherwise usually the draft ran out of time.
        setMsg(update === "by-hand" ? RELOAD_BY_HAND : "The draft did not finish. Reload this page (Ctrl+F5) and try again. If it happens again, tell the developer.");
      }
      onChange();
    });
  }

  return (
    <section className="staff-card">
      <h2>Plans</h2>
      <p className="muted">The AI drafts. A clinician with a registration number approves or rejects. Nothing reaches the client before approval.</p>
      {/* data-unsent: a reload for an app update would cut off a draft that is running (and a second one could start). */}
      <div className="row" data-unsent={pending ? "draft" : undefined}>
        <button className="button button-primary" onClick={draft} disabled={pending || !hasIntake || openDraft}>
          {pending ? "Drafting… (1 to 3 minutes)" : plans.length ? "Draft a new version" : "Draft a plan with AI"}
        </button>
        {!hasIntake && <span className="muted">Save the intake first.</span>}
        {openDraft && <span className="muted">A draft is waiting for a clinician.</span>}
      </div>
      {msg && <p className="notice notice-error" role="alert">{msg}</p>}
      {plans.map((p) => <PlanBlock key={p.id} plan={p} review={reviews.find((r) => r.id === p.review_id) ?? null} me={me} onChange={onChange} />)}
    </section>
  );
}

function PlanBlock({ plan, review, me, onChange }: { plan: Plan; review: Review | null; me: Me; onChange: () => void }) {
  const [notes, setNotes] = useState(plan.clinician_notes ?? "");
  const [msg, setMsg] = useState("");
  const blocked = plan.safety_issues.some((f) => f.level === "block");
  const canDecide = me.role === "clinician" && !!me.registration_no && plan.status === "draft";

  async function decide(status: "approved" | "rejected") {
    if (status === "approved" && !window.confirm("Approve this plan? You confirm it is safe for this client's conditions and medicines.")) return;
    const { error } = await supabaseBrowser().from("plans").update({ status, clinician_notes: notes || null }).eq("id", plan.id);
    if (error) return setMsg(error.message);
    // The database does the rest: it records who approved and when, moves the client on, and puts Saathi's
    // welcome (first plan) or "what changed" (later versions) into the client's app chat.
    if (status === "approved") window.alert(plan.version > 1
      ? "Plan approved. The client sees the new version and what changed in their app now."
      : "Plan approved. The client sees it in their app now, with Saathi's welcome in the chat.");
    onChange();
  }

  return (
    <article className={`plan plan-${plan.status}`}>
      <header className="plan-head">
        <h3>Version {plan.version}</h3>
        <span className={`pill pill-plan-${plan.status}`}>{plan.status === "draft" ? "Draft: not approved" : plan.demo ? "Demo plan: not reviewed" : plan.status === "approved" ? "Approved" : "Rejected"}</span>
        <span className="muted">Drafted {when(plan.drafted_at)} by {plan.ai_model}</span>
      </header>
      {plan.demo && (
        <p className="notice notice-error">Demo plan: sent to the client on {plan.approved_at && when(plan.approved_at)} without a clinician&apos;s review (demo mode).
          To review it, start a plan review for this client and approve the new version.</p>
      )}
      {plan.status !== "draft" && !plan.demo && (
        <p className="notice">{plan.status === "approved" ? "Approved" : "Rejected"} by {plan.approver_name} (reg. {plan.approver_reg_no}) on {plan.approved_at && when(plan.approved_at)}.
          {plan.clinician_notes && <> Notes: {plan.clinician_notes}</>}</p>
      )}
      {plan.version > 1 && (plan.changes || review) && (
        <div className="plan-changes">
          <h4>What changed in this version</h4>
          {review && <p className="muted">From a progress review: {TRIGGER_LABEL[review.trigger]}{review.programme_day ? ` (programme day ${review.programme_day})` : ""}, {when(review.created_at)}. See “Progress reviews” above for the root causes.</p>}
          {plan.changes?.summary && <p>{plan.changes.summary}</p>}
          {!!plan.changes?.list?.length && <ul>{plan.changes.list.map((c, i) => <li key={i}>{c}</li>)}</ul>}
          {plan.changes?.for_client?.text && (<>
            <p><strong>Message the client sees after approval</strong> ({plan.changes.for_client.language}):</p>
            <p className="client-msg" lang={plan.changes.for_client.language}>{plan.changes.for_client.text}</p>
          </>)}
        </div>
      )}
      <PlanView plan={plan.plan} findings={plan.safety_issues} />
      {plan.status === "draft" && (
        <div className="decide">
          {canDecide ? (
            <>
              <div className="field">
                <label htmlFor={`n-${plan.id}`}>Clinician notes</label>
                <textarea id={`n-${plan.id}`} rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
              <div className="row">
                <button className="button button-primary" onClick={() => decide("approved")} disabled={blocked}>Approve plan</button>
                <button className="button button-secondary" onClick={() => decide("rejected")}>Reject</button>
                {blocked && <span className="muted">A safety check blocked this draft. Reject it and draft a new version.</span>}
              </div>
            </>
          ) : (
            <p className="muted">Waiting for a clinician. Only a clinician with a registration number can approve or reject.</p>
          )}
          {msg && <p className="notice notice-error" role="alert">{msg}</p>}
        </div>
      )}
    </article>
  );
}

/* ---------- Progress reviews ---------- */

function Reviews({ signup, reviews, plans, session, onChange }: { signup: Signup; reviews: Review[]; plans: Plan[]; session: Session; onChange: () => void }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  const hasApproved = plans.some((p) => p.status === "approved");
  const draftWaiting = plans.some((p) => p.status === "draft");

  function runNow() {
    setMsg("");
    start(async () => {
      const { data } = await supabaseBrowser().auth.getSession();
      try {
        const r = await runReviewAction(data.session?.access_token ?? session.access_token, signup.id);
        setMsg(r.ok ? (r.status === "drafted" ? "Done: an adjusted plan is waiting below for a clinician." : r.status === "no_change" ? "Done: no change recommended. See the review below." : "The review failed. See the error below.") : r.error);
      } catch (err) {
        const update = reloadIfSafe(err, "review");
        if (update === "reloading") return; // this page is an older version of the app: reloading
        setMsg(update === "by-hand" ? RELOAD_BY_HAND : "The review did not finish. Reload this page and try again.");
      }
      onChange();
    });
  }

  return (
    <section className="staff-card">
      <h2>Progress reviews</h2>
      <p className="muted">Automatic on programme day 7, 15 and 30, then monthly; also when check-ins show the plan is hard to follow, or when the client asks.
        The AI looks for root causes in the check-ins and drafts an adjusted plan when needed. Every adjusted plan waits for a clinician below.</p>
      <div className="row" data-unsent={pending ? "review" : undefined}>
        <button className="button button-secondary" onClick={runNow} disabled={pending || !hasApproved || draftWaiting}>
          {pending ? "Reviewing… (about a minute)" : "Run a progress review now"}
        </button>
        {!hasApproved && <span className="muted">Needs an approved plan first.</span>}
        {draftWaiting && <span className="muted">A draft is already waiting for a clinician.</span>}
      </div>
      {msg && <p className="notice" role="status">{msg}</p>}
      {reviews.length === 0 ? <p className="muted">No reviews yet.</p> : reviews.map((r) => <ReviewBlock key={r.id} r={r} plans={plans} />)}
    </section>
  );
}

function ReviewBlock({ r, plans }: { r: Review; plans: Plan[] }) {
  const plan = plans.find((p) => p.id === r.plan_id);
  const a = r.adherence;
  return (
    <article className="review">
      <header className="plan-head">
        <h3>{TRIGGER_LABEL[r.trigger]}</h3>
        <span className={`pill pill-review-${r.status}`}>{REVIEW_STATUS_LABEL[r.status]}</span>
        <span className="muted">{when(r.created_at)}{r.programme_day ? ` · programme day ${r.programme_day}` : ""}{r.ai_model ? ` · ${r.ai_model}` : ""}</span>
      </header>
      {r.client_note && <p><strong>Client said:</strong> “{r.client_note}”</p>}
      {a && (
        <p className="adherence-line">
          <strong>Adherence ({a.window_days} days):</strong> {a.overall_pct === null ? "not enough check-ins" : `${a.overall_pct}% on plan`} · {a.rated} rated check-ins · {a.days_with_checkin} days with a check-in
          {Object.entries(a.by_area).filter(([, v]) => v.pct !== null).map(([k, v]) => <span key={k} className="muted"> · {k} {v.pct}%</span>)}
        </p>
      )}
      {r.summary && <p className="pre">{r.summary}</p>}
      {!!r.working?.length && (<><h4>Working well</h4><ul>{r.working.map((w, i) => <li key={i}>{w}</li>)}</ul></>)}
      {!!r.blockers?.length && (<>
        <h4>Blockers and root causes</h4>
        <ul className="blockers">{r.blockers.map((b, i) => (
          <li key={i}><strong>{b.what}</strong> <span className="pill">{b.category.replace("_", " ")}</span><br />Root cause: {b.root_cause}{b.evidence && <span className="muted"> · “{b.evidence}”</span>}</li>
        ))}</ul>
      </>)}
      {r.recommended_change && <p><strong>Recommended change:</strong> {r.recommended_change}</p>}
      {plan && <p className="muted">Adjusted plan: version {plan.version} ({plan.status}).</p>}
      {r.error && <p className="notice notice-error">{r.error}</p>}
    </article>
  );
}
