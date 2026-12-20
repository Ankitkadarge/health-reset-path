"use client";
// The client's own page: their approved plan, their details, and stop / delete.
// The database decides what they can see: only their own sign-up and APPROVED plans.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabaseClientArea } from "@/lib/supabase-browser";
import { fill, type ClientDict } from "@/lib/client-i18n";
import { LANG_NAMES, type Lang } from "@/lib/i18n";
import type { PlanDraft } from "@/lib/planner/schema";
import { TodayCard, type TodayDone } from "./TodayCard";
import { SaathiChat } from "./SaathiChat";

type Profile = { name: string | null; email: string | null; language: Lang; signup_id: string | null };
type Signup = { name: string; phone: string; language: Lang; status: string };
type Plan = { plan: PlanDraft; approver_name: string; approved_at: string; version: number };
type State = { kind: "loading" } | { kind: "ready"; profile: Profile; signup: Signup | null; plan: Plan | null };

export function ClientHome({ lang, t }: { lang: Lang; t: ClientDict }) {
  const router = useRouter();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [note, setNote] = useState("");
  const [version, setVersion] = useState(0); // goes up after a check-in or chat, to reload
  const [done, setDone] = useState<TodayDone>({ sleep: false, medication: false, movement: false });
  const a = t.app;

  useEffect(() => {
    const sb = supabaseClientArea();
    let alive = true;
    (async () => {
      const { data } = await sb.auth.getSession();
      if (!data.session) return router.replace(`/${lang}/login`);
      const { data: profile } = await sb.from("profiles").select("name, email, language, signup_id").eq("id", data.session.user.id).maybeSingle();
      if (!alive) return;
      if (!profile) return setState({ kind: "ready", profile: { name: null, email: data.session.user.email ?? null, language: lang, signup_id: null }, signup: null, plan: null });
      const [s, p] = profile.signup_id
        ? await Promise.all([
            sb.from("signups").select("name, phone, language, status").eq("id", profile.signup_id).maybeSingle(),
            sb.from("plans").select("plan, approver_name, approved_at, version").eq("status", "approved").order("version", { ascending: false }).limit(1),
          ])
        : [{ data: null }, { data: [] }];
      if (!alive) return;
      setState({ kind: "ready", profile: profile as Profile, signup: (s.data as Signup) ?? null, plan: ((p.data as Plan[]) ?? [])[0] ?? null });
    })();
    return () => { alive = false; };
  }, [lang, router]);

  const signupId = state.kind === "ready" ? state.profile.signup_id : null;
  useEffect(() => {
    if (!signupId) return;
    // Today's check-ins (India time) decide which one-tap buttons are already done.
    const start = new Date(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) + "T00:00:00+05:30").toISOString();
    supabaseClientArea().from("checkins").select("type").eq("signup_id", signupId).gte("created_at", start)
      .then(({ data }) => {
        const t = new Set(((data as { type: string }[]) ?? []).map((c) => c.type));
        setDone({ sleep: t.has("sleep"), medication: t.has("medication"), movement: t.has("movement") });
      });
  }, [signupId, version]);

  async function request(kind: "stop" | "delete") {
    if (!window.confirm(kind === "stop" ? a.stopConfirm : a.delConfirm)) return;
    const { data, error } = await supabaseClientArea().rpc("client_request", { p_kind: kind });
    setNote(error || !data ? t.errors.generic : kind === "stop" ? a.stopped : a.deleted);
    if (!error && data) setState((st) => (st.kind === "ready" && st.signup ? { ...st, signup: { ...st.signup, status: "opted_out" } } : st));
  }

  async function logout() {
    await supabaseClientArea().auth.signOut();
    router.replace(`/${lang}/login`);
  }

  if (state.kind === "loading") return <p>{t.working}</p>;
  const { profile, signup, plan } = state;
  const name = (signup?.name ?? profile.name ?? "").split(/\s+/)[0];
  const date = (iso: string) => new Date(iso).toLocaleDateString(lang === "en" ? "en-IN" : `${lang}-IN`, { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="client-home">
      <div className="client-top">
        <h1>{fill(a.hello, { name })}</h1>
        <button className="link-button" onClick={logout}>{a.logout}</button>
      </div>

      {signup && plan && (
        <TodayCard lang={lang} a={a} errors={t.errors} plan={plan.plan} approvedAt={plan.approved_at} done={done}
          paused={signup.status === "opted_out"} onLogged={() => setVersion((v) => v + 1)} />
      )}
      {signup && profile.signup_id && (
        <SaathiChat a={a} errors={t.errors} signupId={profile.signup_id} version={version} onActivity={() => setVersion((v) => v + 1)} />
      )}

      {!signup ? (
        <section className="card">
          <h2>{a.notLinkedTitle}</h2>
          <p>{a.notLinked}</p>
        </section>
      ) : !plan ? (
        <section className="card">
          <h2>{a.waitingTitle}</h2>
          <p>{a.waiting}</p>
        </section>
      ) : (
        <PlanForClient plan={plan} a={a} date={date} />
      )}

      {signup && (
        <section className="card">
          <h2>{a.detailsTitle}</h2>
          <dl className="client-facts">
            <dt>{a.phone}</dt><dd>{signup.phone}</dd>
            <dt>{a.language}</dt><dd>{LANG_NAMES[signup.language]}</dd>
          </dl>
          <p><Link href={`/${lang}/privacy`}>{a.privacy}</Link></p>
        </section>
      )}

      {signup && (
        <section className="card">
          <h2>{a.choicesTitle}</h2>
          {signup.status === "opted_out" && <p>{a.optedOut}</p>}
          <div className="client-actions">
            <button className="button button-secondary" onClick={() => request("stop")} disabled={signup.status === "opted_out"}>{a.stop}</button>
            <button className="button button-secondary" onClick={() => request("delete")}>{a.del}</button>
          </div>
          {note && <p className="form-done" role="status">{note}</p>}
        </section>
      )}

      <p className="hint">{a.emergency}</p>
    </div>
  );
}

function PlanForClient({ plan: { plan: p, approver_name, approved_at }, a, date }: { plan: Plan; a: ClientDict["app"]; date: (s: string) => string }) {
  return (
    <>
      <section className="card">
        <h2>{a.planTitle}</h2>
        <p className="hint">{fill(a.approvedBy, { name: approver_name, date: date(approved_at) })}</p>
        <h3>{a.message}</h3>
        <p className="client-msg" lang={p.client_summary.language}>{p.client_summary.text}</p>
        <h3>{a.target}</h3>
        <p>{p.weekly_target_for_saathi.target}</p>
      </section>

      <section className="card">
        <h2>{a.medicines}</h2>
        <p className="hint">{a.medicinesNote}</p>
        <ul>{p.medication_reminders.map((m, i) => <li key={i}><strong>{m.medicine}:</strong> {m.reminder}</li>)}</ul>
      </section>

      <section className="card">
        <h2>{a.meals}</h2>
        {p.diet_plan.days.map((d) => (
          <details key={d.day}>
            <summary>{a.day} {d.day}: {d.theme}</summary>
            <ul className="meal-list">
              {d.meals.map((m, i) => (
                <li key={i}><strong>{m.time} {m.slot}:</strong> {m.items.map((it) => `${it.food} (${it.portion})`).join(", ")}{m.note && <> <em>{m.note}</em></>}</li>
              ))}
            </ul>
          </details>
        ))}
      </section>

      <section className="card">
        <h2>{a.walking}</h2>
        <ul>{p.activity_plan.weeks.map((w, i) => <li key={i}><strong>{w.week}: {w.daily_minutes} {a.minutes}.</strong> {w.what}. {w.how}</li>)}</ul>
        <ul>{p.activity_plan.safety_notes.map((s, i) => <li key={i}>{s}</li>)}</ul>
      </section>

      <section className="card">
        <h2>{a.habits}</h2>
        <ul>{p.daily_habits.map((h, i) => <li key={i}><strong>{h.habit}</strong> ({h.when}): {h.how}</li>)}</ul>
      </section>
    </>
  );
}
