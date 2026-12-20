"use client";
// The client's app: one page, chat first. Saathi greets them each day; tabs hold today's plan, the full plan and progress.
// The database decides what they can see: only their own sign-up, messages, check-ins, reviews and APPROVED plans.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabaseClientArea } from "@/lib/supabase-browser";
import { fill, type ClientDict } from "@/lib/client-i18n";
import { LANG_NAMES, type Lang } from "@/lib/i18n";
import type { AppDict } from "@/lib/app-i18n";
import type { PlanDraft } from "@/lib/planner/schema";
import type { CheckinLite } from "@/lib/planner/adherence";
import { daysSince } from "@/lib/planner/day";
import { TodayCard, type TodayDone } from "./TodayCard";
import { SaathiChat } from "./SaathiChat";
import { ProgressCard, type ReviewRow } from "./ProgressCard";
import { PlanChangeForm } from "./PlanChangeForm";
import { InstallCard } from "./InstallCard";
import { RemindersCard, RemindersSetting, remindersSignOut } from "./Reminders";
import { openerAction } from "./actions";

type Profile = { name: string | null; email: string | null; language: Lang; signup_id: string | null };
type Signup = { name: string; phone: string; language: Lang; status: string; programme_months: number | null };
type Changes = { list?: string[]; for_client?: { language?: string; text?: string } } | null;
type Plan = { plan: PlanDraft; approver_name: string; approved_at: string; version: number; changes: Changes };
type Data = { profile: Profile; signup: Signup | null; plan: Plan | null; startedAt: string | null; reviews: ReviewRow[]; checkins: CheckinLite[] };
type Tab = "chat" | "today" | "plan" | "progress";

export function ClientHome({ lang, t, app }: { lang: Lang; t: ClientDict; app: AppDict }) {
  const router = useRouter();
  const [data, setData] = useState<Data | null>(null);
  const [note, setNote] = useState("");
  const [version, setVersion] = useState(0); // goes up after a check-in or chat, to reload
  const [tab, setTab] = useState<Tab>("chat");
  const [asking, setAsking] = useState(false);
  const opened = useRef(false);
  const a = t.app;

  useEffect(() => {
    const sb = supabaseClientArea();
    let alive = true;
    (async () => {
      const { data: s } = await sb.auth.getSession();
      if (!s.session) return router.replace(`/${lang}/login`);
      const { data: profile } = await sb.from("profiles").select("name, email, language, signup_id").eq("id", s.session.user.id).maybeSingle();
      if (!alive) return;
      const p: Profile = (profile as Profile) ?? { name: null, email: s.session.user.email ?? null, language: lang, signup_id: null };
      if (!p.signup_id) return setData({ profile: p, signup: null, plan: null, startedAt: null, reviews: [], checkins: [] });
      const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
      const [su, pl, first, rv, ck] = await Promise.all([
        sb.from("signups").select("name, phone, language, status, programme_months").eq("id", p.signup_id).maybeSingle(),
        sb.from("plans").select("plan, approver_name, approved_at, version, changes").eq("status", "approved").order("version", { ascending: false }).limit(1),
        sb.from("plans").select("approved_at").eq("status", "approved").order("approved_at", { ascending: true }).limit(1),
        sb.from("reviews").select("id, created_at, trigger, status").order("created_at", { ascending: false }).limit(6),
        sb.from("checkins").select("created_at, type, on_plan, notes, barrier, barrier_detail").gte("created_at", weekAgo).order("created_at"),
      ]);
      if (!alive) return;
      setData({
        profile: p, signup: (su.data as Signup) ?? null, plan: ((pl.data as Plan[]) ?? [])[0] ?? null,
        startedAt: ((first.data as { approved_at: string }[]) ?? [])[0]?.approved_at ?? null,
        reviews: (rv.data as ReviewRow[]) ?? [],
        checkins: ((ck.data as (Omit<CheckinLite, "at"> & { created_at: string })[]) ?? []).map((c) => ({ ...c, at: c.created_at })),
      });
    })();
    return () => { alive = false; };
  }, [lang, router, version]);

  // Once per visit: Saathi's first message of the day (and the daily review checks). The server makes it once a day.
  useEffect(() => {
    if (opened.current || !data?.plan || !data.signup || data.signup.status === "opted_out") return;
    opened.current = true;
    supabaseClientArea().auth.getSession().then(async ({ data: s }) => {
      const r = await openerAction(s.session?.access_token ?? "").catch(() => null);
      if (r?.added) setVersion((v) => v + 1);
    });
  }, [data]);

  async function request(kind: "stop" | "delete") {
    if (!window.confirm(kind === "stop" ? a.stopConfirm : a.delConfirm)) return;
    const { data: ok, error } = await supabaseClientArea().rpc("client_request", { p_kind: kind });
    setNote(error || !ok ? t.errors.generic : kind === "stop" ? a.stopped : a.deleted);
    if (!error && ok) setData((d) => (d?.signup ? { ...d, signup: { ...d.signup, status: "opted_out" } } : d));
  }

  async function logout() {
    await remindersSignOut(); // this phone stops getting this person's reminders
    await supabaseClientArea().auth.signOut();
    router.replace(`/${lang}/login`);
  }

  if (!data) return <p>{t.working}</p>;
  const { profile, signup, plan } = data;
  const name = (signup?.name ?? profile.name ?? "").replace(/\s*\(TEST\)/, "").split(/\s+/)[0];
  const date = (iso: string) => new Date(iso).toLocaleDateString(lang === "en" ? "en-IN" : `${lang}-IN`, { day: "numeric", month: "long", year: "numeric" });
  const paused = signup?.status === "opted_out";
  const day = data.startedAt ? daysSince(data.startedAt) + 1 : null;
  const done: TodayDone = (() => {
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const types = new Set(data.checkins.filter((c) => new Date(c.at).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) === today).map((c) => c.type));
    return { sleep: types.has("sleep"), medication: types.has("medication"), movement: types.has("movement") };
  })();
  const bump = () => setVersion((v) => v + 1);

  return (
    <div className="client-home">
      <div className="client-top">
        <div>
          <h1>{fill(a.hello, { name })}</h1>
          {plan && day && signup?.programme_months && <p className="programme-day">{fill(app.programmeDay, { day: String(day), months: String(signup.programme_months) })}</p>}
        </div>
        <button className="link-button" onClick={logout}>{a.logout}</button>
      </div>

      <InstallCard t={app.install} />
      {signup && plan && !paused && <RemindersCard t={app.reminders} ok={app.install.ok} />}

      {!signup ? (
        <section className="card join-card">
          <h2>{app.joinTitle}</h2>
          <p>{app.joinText}</p>
          <p><Link className="button button-primary" href={`/${lang}/start`}>{app.joinButton}</Link></p>
          <p className="hint">{a.notLinked}</p>
        </section>
      ) : !plan && (
        <section className="card status-card">
          <h2>{app.statusTitle}</h2>
          <ol className="status-steps">
            {app.statusSteps.map((s, i) => <li key={s} className={i === 0 ? "done" : i === 1 ? "now" : undefined} aria-current={i === 1 ? "step" : undefined}>{s}</li>)}
          </ol>
          <p>{a.waiting}</p>
        </section>
      )}

      {signup && plan && (
        <div className="app-tabs" role="tablist" aria-label={a.planTitle}>
          {(["chat", "today", "plan", "progress"] as const).map((k) => (
            <button key={k} role="tab" id={`tab-${k}`} aria-controls={`panel-${k}`} aria-selected={tab === k} className="app-tab" onClick={() => setTab(k)}>{app.tabs[k]}</button>
          ))}
        </div>
      )}

      {signup && profile.signup_id && (!plan || tab === "chat") && (
        <div role={plan ? "tabpanel" : undefined} id="panel-chat" aria-labelledby={plan ? "tab-chat" : undefined}>
          <SaathiChat lang={lang} a={a} app={app} errors={t.errors} signupId={profile.signup_id} version={version}
            canCheckIn={!!plan && !paused} onActivity={bump} />
        </div>
      )}

      {signup && plan && tab === "today" && (
        <div role="tabpanel" id="panel-today" aria-labelledby="tab-today">
          <TodayCard lang={lang} a={a} errors={t.errors} plan={plan.plan} approvedAt={plan.approved_at} done={done} paused={paused} onLogged={bump} />
          <section className="card">
            <h2>{a.target}</h2>
            <p>{plan.plan.weekly_target_for_saathi.target}</p>
            <h3>{a.habits}</h3>
            <ul>{plan.plan.daily_habits.map((h, i) => <li key={i}><strong>{h.habit}</strong> ({h.when}): {h.how}</li>)}</ul>
          </section>
        </div>
      )}

      {signup && plan && tab === "plan" && (
        <div role="tabpanel" id="panel-plan" aria-labelledby="tab-plan">
          <PlanForClient plan={plan} a={a} app={app} date={date} />
        </div>
      )}

      {signup && plan && tab === "progress" && (
        <div role="tabpanel" id="panel-progress" aria-labelledby="tab-progress">
          {asking ? (
            <section className="card"><PlanChangeForm lang={lang} app={app} a={a} errors={t.errors} onClose={() => setAsking(false)} onSent={() => { setAsking(false); bump(); }} /></section>
          ) : (
            <ProgressCard lang={lang} app={app} checkins={data.checkins} reviews={data.reviews} canAsk={!paused} onNotWorking={() => setAsking(true)} />
          )}
        </div>
      )}

      {signup && (
        <details className="card client-more">
          <summary>{app.detailsAndChoices}</summary>
          <dl className="client-facts">
            <dt>{a.phone}</dt><dd>{signup.phone}</dd>
            <dt>{a.language}</dt><dd>{LANG_NAMES[signup.language]}</dd>
          </dl>
          {plan && <RemindersSetting t={app.reminders} />}
          <p><Link href={`/${lang}/privacy`}>{a.privacy}</Link></p>
          <h3>{a.choicesTitle}</h3>
          {paused && <p>{a.optedOut}</p>}
          <div className="client-actions">
            <button className="button button-secondary" onClick={() => request("stop")} disabled={paused}>{a.stop}</button>
            <button className="button button-secondary" onClick={() => request("delete")}>{a.del}</button>
          </div>
          {note && <p className="form-done" role="status">{note}</p>}
        </details>
      )}

      <p className="hint">{a.emergency}</p>
    </div>
  );
}

function PlanForClient({ plan: { plan: p, approver_name, approved_at, version, changes }, a, app, date }: {
  plan: Plan; a: ClientDict["app"]; app: AppDict; date: (s: string) => string;
}) {
  const changeText = changes?.for_client?.text?.trim();
  return (
    <>
      <section className="card">
        <h2>{a.planTitle}</h2>
        <p className="hint">{fill(app.versionNote, { v: String(version) })} · {fill(a.approvedBy, { name: approver_name, date: date(approved_at) })}</p>
        {version > 1 && changeText && (<>
          <h3>{app.changesTitle}</h3>
          <p className="client-msg client-change" lang={changes?.for_client?.language}>{changeText}</p>
        </>)}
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
