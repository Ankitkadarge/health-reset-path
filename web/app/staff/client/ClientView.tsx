"use client";
// One client: sign-up details, full intake, AI plan drafts and clinician approval.
import { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { DICTS } from "@/lib/i18n";
import { STATUS_LABEL, STATUSES, when, type Me, type Plan, type Signup } from "@/lib/staff-types";
import { StaffShell } from "../StaffShell";
import { draftPlanAction } from "../actions";
import { PlanView } from "./PlanView";
import { AccountLink } from "./AccountLink";
import { WhatsAppPanel } from "./WhatsAppPanel";
import { sendWelcomeAction } from "../actions";

const COND = DICTS.en.conditions as Record<string, string>;

export function ClientView() {
  const id = useSearchParams().get("id") ?? "";
  return <StaffShell>{(me, session) => <Client id={id} me={me} session={session} />}</StaffShell>;
}

type Data = { signup: Signup; profile: Record<string, unknown> | null; plans: Plan[] };

function Client({ id, me, session }: { id: string; me: Me; session: Session }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const sb = supabaseBrowser();
    const [s, i, p] = await Promise.all([
      sb.from("signups").select("*").eq("id", id).maybeSingle(),
      sb.from("intakes").select("profile").eq("signup_id", id).maybeSingle(),
      sb.from("plans").select("*").eq("signup_id", id).order("version", { ascending: false }),
    ]);
    if (s.error || !s.data) return setError(s.error?.message ?? "This client was not found. They may have been deleted.");
    setData({ signup: s.data as Signup, profile: (i.data?.profile as Record<string, unknown>) ?? null, plans: (p.data as Plan[]) ?? [] });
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
      <Intake signup={data.signup} profile={data.profile} onSaved={load} />
      <Plans signup={data.signup} hasIntake={!!data.profile} plans={data.plans} me={me} session={session} onChange={load} />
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
        <dt>WhatsApp welcome</dt><dd>{s.welcome_status}</dd>
        <dt>Blood report</dt>
        <dd>{s.report_path ? <button className="link-button" onClick={openReport}>Open report</button> : "None uploaded"}</dd>
      </dl>
      <div className="row">
        <label className="inline-field">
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

  async function save(e: React.FormEvent) {
    e.preventDefault();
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
    if (!error) onSaved();
  }

  return (
    <section className="staff-card">
      <h2>Full intake</h2>
      <p className="muted">Fill this in during the call with the client. The planner uses only what is here.</p>
      <form onSubmit={save}>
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

function Plans({ signup, hasIntake, plans, me, session, onChange }: {
  signup: Signup; hasIntake: boolean; plans: Plan[]; me: Me; session: Session; onChange: () => void;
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
      } catch {
        // Usually the site was updated while this page was open, or the draft ran out of time.
        setMsg("The draft did not finish. Reload this page (Ctrl+F5) and try again. If it happens again, tell the developer.");
      }
      onChange();
    });
  }

  return (
    <section className="staff-card">
      <h2>Plans</h2>
      <p className="muted">The AI drafts. A clinician with a registration number approves or rejects. Nothing reaches the client before approval.</p>
      <div className="row">
        <button className="button button-primary" onClick={draft} disabled={pending || !hasIntake || openDraft}>
          {pending ? "Drafting… (1 to 3 minutes)" : plans.length ? "Draft a new version" : "Draft a plan with AI"}
        </button>
        {!hasIntake && <span className="muted">Save the intake first.</span>}
        {openDraft && <span className="muted">A draft is waiting for a clinician.</span>}
      </div>
      {msg && <p className="notice notice-error" role="alert">{msg}</p>}
      {plans.map((p) => <PlanBlock key={p.id} plan={p} me={me} signup={signup} onChange={onChange} />)}
    </section>
  );
}

function PlanBlock({ plan, me, signup, onChange }: { plan: Plan; me: Me; signup: Signup; onChange: () => void }) {
  const [notes, setNotes] = useState(plan.clinician_notes ?? "");
  const [msg, setMsg] = useState("");
  const blocked = plan.safety_issues.some((f) => f.level === "block");
  const canDecide = me.role === "clinician" && !!me.registration_no && plan.status === "draft";

  async function decide(status: "approved" | "rejected") {
    if (status === "approved" && !window.confirm("Approve this plan? You confirm it is safe for this client's conditions and medicines.")) return;
    const sb = supabaseBrowser();
    const { error } = await sb.from("plans").update({ status, clinician_notes: notes || null }).eq("id", plan.id);
    if (error) return setMsg(error.message);
    if (status === "approved") {
      await sb.from("signups").update({ status: "plan_approved" }).eq("id", signup.id).neq("status", "opted_out");
      // Saathi's welcome goes out as soon as the plan is approved (only if WhatsApp is connected).
      const { data } = await sb.auth.getSession();
      const r = await sendWelcomeAction(data.session?.access_token ?? "", signup.id);
      window.alert(r.ok ? "Plan approved. " + r.note : "Plan approved. The WhatsApp welcome was not sent: " + r.error);
    }
    onChange();
  }

  return (
    <article className={`plan plan-${plan.status}`}>
      <header className="plan-head">
        <h3>Version {plan.version}</h3>
        <span className={`pill pill-plan-${plan.status}`}>{plan.status === "draft" ? "Draft: not approved" : plan.status === "approved" ? "Approved" : "Rejected"}</span>
        <span className="muted">Drafted {when(plan.drafted_at)} by {plan.ai_model}</span>
      </header>
      {plan.status !== "draft" && (
        <p className="notice">{plan.status === "approved" ? "Approved" : "Rejected"} by {plan.approver_name} (reg. {plan.approver_reg_no}) on {plan.approved_at && when(plan.approved_at)}.
          {plan.clinician_notes && <> Notes: {plan.clinician_notes}</>}</p>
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
