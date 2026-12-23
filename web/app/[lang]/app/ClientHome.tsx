"use client";
// The client's app: one page, chat first. Saathi greets them each day; tabs hold today's plan, the full plan and progress.
// The database decides what they can see: only their own sign-up, messages, check-ins, reviews and APPROVED plans.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabaseClientArea } from "@/lib/supabase-browser";
import { dropDraft, dropDrafts, keepDraft, keepOnUpdate, peekDraft, reloadIfOutOfDate } from "@/lib/app-update";
import { fill, type ClientDict } from "@/lib/client-i18n";
import { nextPlanCheck } from "@/lib/plan-wait";
import { LANG_NAMES, type Lang } from "@/lib/i18n";
import { waitingSteps, type AppDict } from "@/lib/app-i18n";
import type { PlanDraft } from "@/lib/planner/schema";
import type { CheckinLite } from "@/lib/planner/adherence";
import { daysSince, istDate, planDayIndex } from "@/lib/planner/day";
import type { ItemStatus, Tick, TickStatus } from "@/lib/saathi/checklist";
import { dayItems, progress, walkMinutes } from "@/lib/saathi/checklist";
import { TodayCard } from "./TodayCard";
import { SaathiChat } from "./SaathiChat";
import { ProgressCard, type ReviewRow } from "./ProgressCard";
import { PlanChangeForm } from "./PlanChangeForm";
import { InstallCard } from "./InstallCard";
import { RemindersCard, RemindersSetting, remindersSignOut } from "./Reminders";
import { openerAction } from "./actions";
import { Icon, type IconName } from "../Icon";
import { CardTitle, HabitList, MealTimeline, TodayRing } from "./ui";

/** Minutes walked today, from today's one-tap walks ("Walked 20 min ..."). */
function walkedOn(checkins: CheckinLite[], day: string) {
  return checkins.filter((c) => c.type === "movement" && istDate(new Date(c.at)) === day)
    .reduce((sum, c) => sum + (Number(/^Walked (\d+) min/.exec(c.notes ?? "")?.[1]) || 0), 0);
}

/** Before the ticks table exists (or if it cannot be read): today's sleep, medicines and walk from the check-ins. */
function ticksFromCheckins(checkins: CheckinLite[], day: string, walkGoal: number | null): Tick[] {
  const today = checkins.filter((c) => istDate(new Date(c.at)) === day);
  const out: Tick[] = [];
  if (today.some((c) => c.type === "sleep")) out.push({ item: "sleep", status: "done" });
  const meds = today.filter((c) => c.type === "medication").at(-1);
  if (meds) out.push({ item: "meds", status: meds.on_plan === "no" ? "missed" : "done" });
  const walked = walkedOn(checkins, day);
  if (walked > 0) out.push({ item: "walk", status: (walkGoal == null || walked >= walkGoal ? "done" : "partly") as TickStatus });
  return out;
}

type Profile = { name: string | null; email: string | null; language: Lang; signup_id: string | null };
type Signup = { name: string; phone: string; language: Lang; status: string; programme_months: number | null; consent_text_version: string | null };
type Changes = { list?: string[]; for_client?: { language?: string; text?: string } } | null;
// demo: sent before a clinician reviewed it (demo mode, supabase/migrations/20261222200000_demo_plans.sql); no approver.
type Plan = { plan: PlanDraft; approver_name: string | null; approved_at: string; version: number; changes: Changes; demo: boolean };
type Data = { profile: Profile; signup: Signup | null; plan: Plan | null; demoWaiting?: boolean; startedAt: string | null; reviews: ReviewRow[]; checkins: CheckinLite[]; ticks: Tick[] | null };
const TABS = ["chat", "today", "plan", "progress"] as const;
type Tab = (typeof TABS)[number];
const TAB_ICON: Record<Tab, IconName> = { chat: "chat", today: "sun", plan: "clipboard", progress: "chart" };

// Where the person was when the page reloaded for an app update (lib/app-update.ts): the tab, and whether the
// "My plan isn't working" form was open on the Progress tab. Put back once, so they carry on where they were.
type Place = { tab: Tab; asking: boolean };
function keptPlace(): Place | null {
  const p = peekDraft<Place>("place");
  return p && (TABS as readonly string[]).includes(p.tab) ? { tab: p.tab, asking: p.asking === true } : null;
}

export function ClientHome({ lang, t, app }: { lang: Lang; t: ClientDict; app: AppDict }) {
  const router = useRouter();
  const [data, setData] = useState<Data | null>(null);
  const [note, setNote] = useState("");
  const [version, setVersion] = useState(0); // goes up after a check-in or chat, to reload
  const [tab, setTab] = useState<Tab>(() => keptPlace()?.tab ?? "chat");
  const [asking, setAsking] = useState(() => keptPlace()?.asking ?? false);
  // A tick shows at once (on the list and in the ring); it is dropped when the saved ticks come back from the database.
  const [shown, setShown] = useState<{ base: Tick[] | null; map: Record<string, ItemStatus> }>({ base: null, map: {} });
  // The ring and the list celebrate once, at the moment the last step is ticked (not on every visit).
  const [seen, setSeen] = useState<string | null>(null);
  const [cheer, setCheer] = useState(false);
  const opened = useRef(false);
  const waitingSince = useRef<number | null>(null); // when this page started waiting for the first plan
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
      if (!p.signup_id) return setData({ profile: p, signup: null, plan: null, startedAt: null, reviews: [], checkins: [], ticks: null });
      const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
      const [su, pl, first, rv, ck, tk, dm] = await Promise.all([
        sb.from("signups").select("name, phone, language, status, programme_months, consent_text_version").eq("id", p.signup_id).maybeSingle(),
        sb.from("plans").select("plan, approver_name, approved_at, version, changes, demo").eq("status", "approved").order("version", { ascending: false }).limit(1),
        sb.from("plans").select("approved_at").eq("status", "approved").order("approved_at", { ascending: true }).limit(1),
        sb.from("reviews").select("id, created_at, trigger, status").order("created_at", { ascending: false }).limit(6),
        sb.from("checkins").select("created_at, type, on_plan, notes, barrier, barrier_detail").gte("created_at", weekAgo).order("created_at"),
        sb.from("day_ticks").select("item, status").eq("day", istDate(new Date())),
        sb.rpc("demo_plans_on"),
      ]);
      if (!alive) return;
      setData({
        profile: p, signup: (su.data as Signup) ?? null, plan: ((pl.data as Plan[]) ?? [])[0] ?? null,
        startedAt: ((first.data as { approved_at: string }[]) ?? [])[0]?.approved_at ?? null,
        reviews: (rv.data as ReviewRow[]) ?? [],
        checkins: ((ck.data as (Omit<CheckinLite, "at"> & { created_at: string })[]) ?? []).map((c) => ({ ...c, at: c.created_at })),
        ticks: tk.error ? null : ((tk.data as Tick[]) ?? []),
        // Waiting for a demo plan: demo mode is on and they agreed to the demo wording (it comes in minutes, unreviewed).
        demoWaiting: dm.data === true && !!(su.data as Signup | null)?.consent_text_version?.endsWith("+demo"),
      });
    })();
    return () => { alive = false; };
  }, [lang, router, version]);

  // Waiting for the first plan: the page looks again by itself (lib/plan-wait.ts), so the plan and Saathi's greeting
  // appear without closing and opening the app. It asks only whether a plan is there, and loads the page again once
  // it is. In the background it doesn't look; it looks as soon as it is back on screen.
  useEffect(() => {
    if (!data) return;
    const w = { joined: !!data.signup, hasPlan: !!data.plan, optedOut: data.signup?.status === "opted_out", demo: !!data.demoWaiting };
    if (nextPlanCheck(w, 0) === null) return;
    const since = (waitingSince.current ??= Date.now());
    let timer = 0, alive = true, looking = false;
    const later = () => { timer = window.setTimeout(look, nextPlanCheck(w, Date.now() - since) ?? 60_000); };
    async function look() {
      if (looking) return;
      window.clearTimeout(timer);
      if (document.visibilityState === "visible") {
        looking = true;
        let here = false;
        try {
          const { data: pl } = await supabaseClientArea().from("plans").select("version").eq("status", "approved").limit(1);
          here = !!pl?.length;
        } catch { /* offline for a moment: look again later */ } finally { looking = false; }
        if (!alive) return;
        if (here) return setVersion((v) => v + 1);
      }
      later();
    }
    const back = () => { if (document.visibilityState === "visible") void look(); };
    later();
    document.addEventListener("visibilitychange", back);
    return () => { alive = false; window.clearTimeout(timer); document.removeEventListener("visibilitychange", back); };
  }, [data]);

  useEffect(() => dropDraft("place"), []); // back in place now
  useEffect(() => keepOnUpdate(() => { if (tab !== "chat" || asking) keepDraft("place", { tab, asking }); }), [tab, asking]);

  // Once per visit: Saathi's first message of the day (and the daily review checks). The server makes it once a day.
  useEffect(() => {
    if (opened.current || !data?.plan || !data.signup || data.signup.status === "opted_out") return;
    opened.current = true;
    supabaseClientArea().auth.getSession().then(async ({ data: s }) => {
      // An older version of the app reloads, quietly: the person did nothing, so there is nothing to try again.
      const r = await openerAction(s.session?.access_token ?? "").catch((err: unknown) => { reloadIfOutOfDate(err, false); return null; });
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
    dropDrafts("all"); // anything kept for a reload after an app update: the next person on this phone never sees it
    await remindersSignOut(); // this phone stops getting this person's reminders
    await supabaseClientArea().auth.signOut();
    router.replace(`/${lang}/login`);
  }

  // Today's list, worked out here so the ring in the welcome panel and the Today tab always show the same count.
  const plan = data?.plan ?? null;
  const day = data?.startedAt ? daysSince(data.startedAt) + 1 : null;
  // Only once the data has loaded in the browser: the page itself is built ahead, without a date.
  const today = data ? istDate(new Date()) : "";
  const walkGoal = plan ? walkMinutes(plan.plan, day) : null;
  const saved = data ? (data.ticks ?? ticksFromCheckins(data.checkins, today, walkGoal)) : [];
  const local = data && shown.base === data.ticks ? shown.map : {};
  const ticks: Tick[] = [
    ...saved.filter((x) => !(x.item in local)),
    ...Object.entries(local).flatMap(([item, status]) => (status === "open" ? [] : [{ item, status: status as TickStatus }])),
  ];
  const list = progress(plan ? dayItems(plan.plan, { programmeDay: day, approvedAt: plan.approved_at }) : [], ticks);
  const count = data && plan ? `${list.done}/${list.total}` : null;
  if (count !== seen) {
    setSeen(count);
    const [before, total] = (seen ?? "").split("/").map(Number);
    if (seen && count && before < total && list.total > 0 && list.done === list.total) setCheer(true);
    else if (list.done !== list.total) setCheer(false);
  }

  if (!data) return <AppSkeleton label={t.working} />;
  const { profile, signup } = data;
  const name = (signup?.name ?? profile.name ?? "").replace(/\s*\(TEST\)/, "").split(/\s+/)[0];
  const date = (iso: string) => new Date(iso).toLocaleDateString(lang === "en" ? "en-IN" : `${lang}-IN`, { day: "numeric", month: "long", year: "numeric" });
  const paused = signup?.status === "opted_out";
  const months = signup?.programme_months ?? null;
  const bump = () => setVersion((v) => v + 1);
  const tabs = !!(signup && plan);
  const chatShown = !plan || tab === "chat";
  const showTick = (key: string, status: ItemStatus | null) => setShown({
    base: data.ticks,
    map: status === null ? Object.fromEntries(Object.entries(local).filter(([k]) => k !== key)) : { ...local, [key]: status },
  });
  // A new tab starts at the top, the way phone apps do.
  const pick = (k: Tab) => { setTab(k); window.scrollTo({ top: 0, behavior: "instant" }); };

  return (
    <div className={tabs ? "client-home has-tabs" : "client-home"} data-tab={tabs ? tab : undefined}>
      <div className="app-hero">
        <div className="app-hero-text">
          <h1>{fill(a.hello, { name })}</h1>
          {plan && day !== null && months !== null && <p className="programme-day">{fill(app.programmeDay, { day: String(day), months: String(months) })}</p>}
        </div>
        {tabs && list.total > 0 && (
          <TodayRing statuses={list.items.map((i) => i.status)} label={a.todayTitle} cheer={cheer}
            ariaLabel={`${a.listTitle}: ${fill(a.listProgress, { done: String(list.done), total: String(list.total) })}`} onOpen={() => pick("today")} />
        )}
      </div>

      <InstallCard t={app.install} />
      {signup && plan && !paused && <RemindersCard t={app.reminders} ok={app.install.ok} />}

      {!signup ? (
        <section className="card join-card">
          <CardTitle icon="form">{app.joinTitle}</CardTitle>
          <p>{app.joinText}</p>
          <p><Link className="button button-primary" href={`/${lang}/start`}>{app.joinButton}</Link></p>
          <p className="hint">{a.notLinked}</p>
        </section>
      ) : !plan && (
        <section className="card status-card">
          <CardTitle icon="clinician">{app.statusTitle}</CardTitle>
          <ol className="status-steps">
            {waitingSteps(app, !!data.demoWaiting).map((s, i) => (
              <li key={s} className={i === 0 ? "done" : i === 1 ? "now" : undefined} aria-current={i === 1 ? "step" : undefined}>
                <span className="step-dot">{i === 0 && <Icon name="check" />}</span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
          <p>{data.demoWaiting ? a.waitingDemo : a.waiting}</p>
        </section>
      )}

      {tabs && (
        <div className="app-tabs" role="tablist" aria-label={a.planTitle}>
          {TABS.map((k) => (
            <button key={k} role="tab" id={`tab-${k}`} aria-controls={`panel-${k}`} aria-selected={tab === k} className="app-tab" onClick={() => pick(k)}>
              <span className="tab-icon"><Icon name={TAB_ICON[k]} /></span>
              <span className="tab-label">{app.tabs[k]}</span>
            </button>
          ))}
        </div>
      )}

      {/* The chat stays on the page while another tab is open, so a message being typed (or a photo) waits there. */}
      {signup && profile.signup_id && (
        <div role={plan ? "tabpanel" : undefined} id="panel-chat" aria-labelledby={plan ? "tab-chat" : undefined} hidden={!chatShown}>
          <SaathiChat lang={lang} a={a} app={app} errors={t.errors} signupId={profile.signup_id} version={version}
            canCheckIn={!!plan && !paused} fill={tabs} shown={chatShown} onActivity={bump} />
        </div>
      )}

      {signup && plan && tab === "today" && (
        <div role="tabpanel" id="panel-today" aria-labelledby="tab-today">
          <TodayCard lang={lang} a={a} errors={t.errors} plan={plan.plan} approvedAt={plan.approved_at}
            list={list} walkedToday={walkedOn(data.checkins, today)} paused={paused} cheer={cheer} onShow={showTick} onLogged={bump} />
          <section className="card">
            <CardTitle icon="target">{a.target}</CardTitle>
            <p className="goal-text">{plan.plan.weekly_target_for_saathi.target}</p>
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
            <section className="card"><PlanChangeForm lang={lang} app={app} a={a} errors={t.errors} owner={profile.signup_id ?? ""} onClose={() => setAsking(false)} onSent={() => { setAsking(false); bump(); }} /></section>
          ) : (
            <ProgressCard lang={lang} app={app} checkins={data.checkins} reviews={data.reviews} canAsk={!paused} onNotWorking={() => setAsking(true)} />
          )}
        </div>
      )}

      <details className="card client-more">
        <summary>
          <span className="card-icon"><Icon name="person" /></span>
          <span className="client-more-title">{app.detailsAndChoices}</span>
          <Icon name="chevron" className="chev" />
        </summary>
        {signup && (
          <dl className="client-facts">
            <dt>{a.phone}</dt><dd>{signup.phone}</dd>
            <dt>{a.language}</dt><dd>{LANG_NAMES[signup.language]}</dd>
          </dl>
        )}
        {plan && <RemindersSetting t={app.reminders} />}
        <p><Link href={`/${lang}/privacy`}>{a.privacy}</Link></p>
        {signup && (<>
          <h3>{a.choicesTitle}</h3>
          {paused && <p>{a.optedOut}</p>}
          <div className="client-actions">
            <button className="button button-secondary" onClick={() => request("stop")} disabled={paused}>{a.stop}</button>
            <button className="button button-secondary" onClick={() => request("delete")}>{a.del}</button>
          </div>
          {note && <p className="form-done" role="status">{note}</p>}
        </>)}
        <p className="client-logout">
          <button type="button" className="button button-secondary" onClick={logout}><Icon name="logout" />{a.logout}</button>
        </p>
      </details>

      <p className="app-emergency"><Icon name="call" /><span>{a.emergency}</span></p>
    </div>
  );
}

// While the app loads: the shapes of the welcome panel and a card, so nothing jumps when the words arrive.
function AppSkeleton({ label }: { label: string }) {
  return (
    <div className="client-home app-skeleton" aria-busy="true">
      <div className="app-hero"><span className="sk sk-title" /><span className="sk sk-line" /></div>
      <div className="card"><span className="sk sk-line" /><span className="sk sk-line" /><span className="sk sk-line sk-short" /></div>
      <p className="visually-hidden" role="status">{label}</p>
    </div>
  );
}

function PlanForClient({ plan: { plan: p, approver_name, approved_at, version, changes, demo }, a, app, date }: {
  plan: Plan; a: ClientDict["app"]; app: AppDict; date: (s: string) => string;
}) {
  const changeText = changes?.for_client?.text?.trim();
  const todayMeals = planDayIndex(approved_at, p.diet_plan.days.length); // today's day of the meal plan opens first
  return (
    <>
      <section className="card">
        <CardTitle icon="clipboard">{a.planTitle}</CardTitle>
        {demo
          ? <p className="approval approval-demo"><Icon name="help" /><span>{fill(a.demoPlan, { date: date(approved_at) })}</span></p>
          : <p className="approval"><Icon name="shield" /><span>{fill(a.approvedBy, { name: approver_name ?? "", date: date(approved_at) })}</span></p>}
        <p className="plan-version">{fill(app.versionNote, { v: String(version) })}</p>
        {version > 1 && changeText && (<>
          <h3>{app.changesTitle}</h3>
          <p className="client-msg client-change" lang={changes?.for_client?.language}>{changeText}</p>
        </>)}
        <h3>{a.message}</h3>
        <p className="client-msg" lang={p.client_summary.language}>{p.client_summary.text}</p>
        <h3>{a.target}</h3>
        <p className="goal-text">{p.weekly_target_for_saathi.target}</p>
      </section>

      <section className="card">
        <CardTitle icon="pill">{a.medicines}</CardTitle>
        <p className="card-note">{a.medicinesNote}</p>
        <ul className="med-list">{p.medication_reminders.map((m, i) => <li key={i}><strong>{m.medicine}</strong> <span>{m.reminder}</span></li>)}</ul>
      </section>

      <section className="card">
        <CardTitle icon="utensils">{a.meals}</CardTitle>
        <div className="meal-days">
          {p.diet_plan.days.map((d, i) => (
            <details key={d.day} open={i === todayMeals} className={i === todayMeals ? "is-today" : undefined}>
              <summary>
                <span className="meal-day-tag">{a.day} {d.day}</span>
                <span className="meal-day-theme">{d.theme}</span>
                {i === todayMeals && <span className="today-tag">{a.todayTitle}</span>}
                <Icon name="chevron" className="chev" />
              </summary>
              <MealTimeline meals={d.meals} notes />
            </details>
          ))}
        </div>
      </section>

      <section className="card">
        <CardTitle icon="walk">{a.walking}</CardTitle>
        <ol className="walk-weeks">
          {p.activity_plan.weeks.map((w, i) => (
            <li key={i}>
              <span className="walk-minutes"><b>{w.daily_minutes}</b> {a.minutes}</span>
              <span className="walk-text"><strong>{w.week}</strong> {w.what}. {w.how}</span>
            </li>
          ))}
        </ol>
        <ul className="safety-notes">{p.activity_plan.safety_notes.map((s, i) => <li key={i}>{s}</li>)}</ul>
      </section>

      <section className="card">
        <CardTitle icon="repeat">{a.habits}</CardTitle>
        <HabitList habits={p.daily_habits} />
      </section>
    </>
  );
}
