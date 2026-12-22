"use client";
// The enrolment wizard: consent → about you → health → blood tests → your day → account, then send.
// Answers stay in this browser (localStorage) until they are sent, so a confirmation email or a closed tab loses nothing.
// The server checks everything again; the browser checks are only for friendly messages.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabaseClientArea } from "@/lib/supabase-browser";
import { dropDraft, keepDraft, keepOnUpdate, peekDraft, reloadIfOutOfDate } from "@/lib/app-update";
import { fill } from "@/lib/client-i18n";
import { CONDITIONS, LANGS, LANG_NAMES, type Lang } from "@/lib/i18n";
import { startingAnswers, type KeptStart } from "@/lib/start-draft";
import { ACTIVITY, ALCOHOL, DIET_TYPES, MONTHS, SEXES, SMOKING, emptyAnswers, enrolSchema, labsMissingOrOld, type EnrolField } from "@/lib/enrol-schema";
import { MAX_REPORT_BYTES, REPORT_TYPES } from "@/lib/signup-schema";
import { APPROVAL_POINT, type StartDict } from "@/lib/start-i18n";
import { confirmReport } from "@/app/actions";
import { enrollAction } from "./actions";
import { Icon, type IconName } from "../Icon";
import { PasswordInput } from "../PasswordInput";

// The consent points, in order: what we collect, why, who sees it, clinician approval, stopping and deleting,
// not an emergency service. Same icons as the home page uses for the same ideas.
const CONSENT_ICONS: IconName[] = ["form", "target", "team", "approved", "lock", "call"];
// Each point starts with its gist ("Why:", "Who sees it:" or its first sentence), shown in bold so the list
// can be scanned. The words themselves are unchanged.
function gist(text: string): [string, string] {
  const m = /^(.+?[:।.])\s+([\s\S]+)$/.exec(text);
  return m ? [m[1], m[2]] : ["", text];
}

type Answers = Record<EnrolField, string | string[] | boolean>;
const STORE = "hrp-start-v1";
const STEPS = ["consent", "about", "health", "labs", "life", "account"] as const;
type Step = (typeof STEPS)[number];
const LAB_KEYS = ["hba1c_pct", "fasting_glucose_mgdl", "tsh_miu_l", "ldl_mgdl", "hdl_mgdl", "triglycerides_mgdl", "creatinine_mgdl", "egfr"] as const;
const STEP_FIELDS: Record<Step, EnrolField[]> = {
  consent: ["consent"],
  about: ["name", "phone", "age", "sex", "language", "programme_months"],
  health: ["conditions", "other_condition", "history", "medications", "allergies", "height_cm", "weight_kg", "waist_cm", "bp"],
  labs: ["labs_date", ...LAB_KEYS],
  life: ["wake", "sleep", "region", "diet_type", "meal_breakfast", "meal_lunch", "meal_snack", "meal_dinner", "tea_coffee", "activity", "activity_note", "work", "minutes_per_day", "smoking", "alcohol", "goal", "notes"],
  account: [],
};

export function StartWizard({ lang, t }: { lang: Lang; t: StartDict }) {
  const [a, setA] = useState<Answers>(() => emptyAnswers(lang, "6"));
  const [step, setStep] = useState<Step>("consent");
  const [errs, setErrs] = useState<Partial<Record<EnrolField, string>>>({});
  const [restored, setRestored] = useState(false);
  const [langChosen, setLangChosen] = useState(false); // the person tapped a language for Saathi themselves
  // Demo mode (plans shown before a clinician reviews them): null until the database has answered.
  const [demo, setDemo] = useState<boolean | null>(null);
  const [consentDemo, setConsentDemo] = useState(false); // the consent was ticked while the demo wording was shown
  const [file, setFile] = useState<File | null>(null);
  const [fileErr, setFileErr] = useState("");
  const [reportAgain, setReportAgain] = useState(false);
  const [session, setSession] = useState<{ token: string; email: string } | null>(null);
  const [enrolled, setEnrolled] = useState(false);
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [alert, setAlert] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const [done, setDone] = useState<null | { updated: boolean; uploadFailed: boolean }>(null);
  const top = useRef<HTMLDivElement>(null);

  // Restore saved answers, and pick up a sign-in (also the one that arrives from a confirmation email link).
  // This runs each time the form comes on screen: Next.js (cacheComponents) keeps a page that was left hidden, with
  // its old answers, and shows it again on a return visit. So the kept answers are read afresh every time, and the
  // language rule in startingAnswers sees the person's latest choice made on another language's page.
  useEffect(() => {
    let saved: (KeptStart & { step?: Step }) | null = null;
    try { saved = JSON.parse(localStorage.getItem(STORE) ?? "null"); } catch { /* ignore */ }
    // The page reloaded for an app update while a report was picked: the answers are back, the report has to be picked again.
    const report = peekDraft("start-report") === true;
    dropDraft("start-report");
    // The programme just picked on the landing page (?months=3|6|12) wins over a kept one; the language follows the page
    // unless the person chose it. Then ?months leaves the address, so a later reload keeps a change made on step 2.
    const url = new URL(location.href);
    const start = startingAnswers(lang, saved, url.searchParams.get("months"));
    setA(start.a);
    setLangChosen(start.langChosen);
    setConsentDemo(saved?.consentDemo === true);
    if (url.searchParams.has("months")) { url.searchParams.delete("months"); history.replaceState(history.state, "", url); }
    if (saved?.step && STEPS.includes(saved.step)) setStep(saved.step);
    if (report) { setStep("labs"); setReportAgain(true); }
    setRestored(true);

    const sb = supabaseClientArea();
    sb.rpc("demo_plans_on").then(({ data, error }) => setDemo(!error && data === true), () => setDemo(false));
    const onSession = async (s: { access_token: string; user: { id: string; email?: string } } | null) => {
      setSession(s ? { token: s.access_token, email: s.user.email ?? "" } : null);
      if (!s) return;
      const { data } = await sb.from("profiles").select("signup_id").eq("id", s.user.id).maybeSingle();
      setEnrolled(!!data?.signup_id);
      if (saved?.a?.consent && !report) setStep("account"); // came back from the email link: everything is filled in
    };
    sb.auth.getSession().then(({ data }) => onSession(data.session));
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => { if (s) onSession(s); else setSession(null); });
    return () => {
      sub.subscription.unsubscribe();
      // Hidden: until the answers are read again, its old copy must not be saved over newer ones.
      setRestored(false);
    };
    // `lang` never changes for one form: each language's page has its own.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A consent ticked under the usual wording does not cover the demo wording: the person ticks it again.
  useEffect(() => {
    if (restored && demo === true && a.consent === true && !consentDemo) setA((cur) => ({ ...cur, consent: false }));
  }, [restored, demo, a.consent, consentDemo]);

  useEffect(() => {
    if (restored && !done) localStorage.setItem(STORE, JSON.stringify({ a, step, langChosen, consentDemo }));
  }, [a, step, langChosen, consentDemo, restored, done]);

  // The answers above survive a reload for an app update; a picked report can't, so the reloaded page asks for it again
  // and shows the report box, where the request is.
  useEffect(() => (file ? keepOnUpdate(() => keepDraft("start-report", true)) : undefined), [file]);
  useEffect(() => {
    if (reportAgain && step === "labs") document.getElementById("f-report")?.scrollIntoView({ block: "center" });
  }, [reportAgain, step]);

  const set = (k: EnrolField, v: string | string[] | boolean) => { setA((cur) => ({ ...cur, [k]: v })); setErrs((e) => ({ ...e, [k]: undefined })); };
  const val = (k: EnrolField) => String(a[k] ?? "");

  function check(fields: EnrolField[]): boolean {
    const r = enrolSchema.safeParse(a);
    const found: Partial<Record<EnrolField, string>> = {};
    if (!r.success) for (const i of r.error.issues) {
      const k = String(i.path[0]) as EnrolField;
      if (!fields.includes(k) || found[k]) continue;
      found[k] = k === "consent" ? t.errors.consent : k === "age" ? t.errors.age
        : i.message === "phone" ? t.errors.phone : i.message === "number" ? t.errors.number : i.message === "time" ? t.errors.time
        : i.message === "bp" ? t.errors.bp : t.errors.required;
    }
    setErrs(found);
    return Object.keys(found).length === 0;
  }

  const index = STEPS.indexOf(step);
  const go = (s: Step) => { setStep(s); setAlert(""); requestAnimationFrame(() => top.current?.scrollIntoView({ behavior: "smooth", block: "start" })); };
  function next(e: React.FormEvent) {
    e.preventDefault();
    if (step === "labs" && fileErr) return;
    if (!check(STEP_FIELDS[step])) { setAlert(t.errors.fix); return; }
    go(STEPS[index + 1]);
  }

  function pickFile(f: File | null) {
    setFileErr("");
    if (f && (!(f.type in REPORT_TYPES) || f.size > MAX_REPORT_BYTES)) { setFile(null); setFileErr(t.errors.file); return; }
    setFile(f);
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setAlert("");
    // Check every step once more; jump to the first one that needs fixing.
    for (const s of STEPS) if (!check(STEP_FIELDS[s])) { go(s); setAlert(t.errors.fix); return; }
    setBusy(true);
    try {
      let token = session?.token;
      const sb = supabaseClientArea();
      if (!token) {
        const mail = email.trim().toLowerCase();
        if (!mail || !password) { setAlert(t.errors.required); return; }
        if (mode === "signup") {
          if (password.length < 8) { setAlert(t.errors.weakPassword); return; }
          const { data, error } = await sb.auth.signUp({ email: mail, password,
            options: { data: { name: val("name").slice(0, 100), language: val("language") }, emailRedirectTo: `${location.origin}/${lang}/start` } });
          if (error) { const m = error.message.toLowerCase(); setAlert(m.includes("already") ? t.errors.exists : m.includes("password") ? t.errors.weakPassword : t.errors.generic); return; }
          if (!data.session) { setSentTo(mail); return; } // email confirmation is on: the answers wait here
          token = data.session.access_token;
        } else {
          const { data, error } = await sb.auth.signInWithPassword({ email: mail, password });
          if (error || !data.session) { setAlert(error?.message.toLowerCase().includes("invalid") ? t.errors.badLogin : t.errors.generic); return; }
          token = data.session.access_token;
        }
      }

      const r = await enrollAction(token, a, demo === true && consentDemo);
      if (!r.ok) {
        if (r.fields?.length) { const s = STEPS.find((x) => STEP_FIELDS[x].some((f) => r.fields!.includes(f))); if (s) { check(STEP_FIELDS[s]); go(s); } }
        setAlert(r.error === "phone_taken" ? t.errors.phoneTaken : r.error === "already_active" ? t.errors.alreadyActive : r.error === "busy" ? t.errors.busy
          : r.error === "signin" ? t.errors.signin : r.error === "bad" ? t.errors.fix : t.errors.generic);
        if (r.error === "already_active") setEnrolled(true);
        return;
      }

      let uploadFailed = false;
      if (file && !r.updated) {
        const path = `${r.signup_id}/report.${REPORT_TYPES[file.type]}`;
        const up = await sb.storage.from("reports").upload(path, file, { contentType: file.type, upsert: false });
        // The answers are in, so this never reloads the page, even for an app update: sending again would not attach
        // the report (an update skips it). It says the report did not upload, so it can be shown to the care team later.
        uploadFailed = !!up.error || !(await confirmReport(r.signup_id, path).catch(() => ({ ok: false }))).ok;
      }
      localStorage.removeItem(STORE);
      setDone({ updated: r.updated, uploadFailed });
    } catch (err) {
      if (reloadIfOutOfDate(err)) return; // this page is an older version of the app: reloading, the answers are kept
      setAlert(t.errors.generic);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="form-done start-done" role="status" tabIndex={-1}>
        <p className="form-done-main">{t.doneTitle}</p>
        <p>{done.updated ? t.doneUpdated : demo === true && consentDemo ? t.demo.doneText : t.doneText}</p>
        {done.uploadFailed && <p>{t.uploadFailed}</p>}
        <p><Link className="button button-primary" href={`/${lang}/app`}>{t.openApp}</Link></p>
      </div>
    );
  }

  // Small building blocks, so every field looks and behaves the same.
  const err = (k: EnrolField) => errs[k] && <p className="field-error" id={`e-${k}`}>{errs[k]}</p>;
  const input = (k: EnrolField, label: string, o: { hint?: string; type?: string; inputMode?: "numeric" | "decimal" | "tel" | "text"; short?: boolean; auto?: string; max?: number } = {}) => (
    <div className={`field${o.short ? " field-short" : ""}`}>
      <label htmlFor={`f-${k}`}>{label}</label>
      <input id={`f-${k}`} data-kept="" type={o.type ?? "text"} inputMode={o.inputMode} autoComplete={o.auto ?? "off"} maxLength={o.max ?? 300}
        value={val(k)} onChange={(e) => set(k, e.target.value)} aria-invalid={!!errs[k] || undefined}
        aria-describedby={[o.hint && `h-${k}`, errs[k] && `e-${k}`].filter(Boolean).join(" ") || undefined} />
      {o.hint && <p className="hint" id={`h-${k}`}>{o.hint}</p>}
      {err(k)}
    </div>
  );
  const area = (k: EnrolField, label: string, hint?: string, max = 1000) => (
    <div className="field">
      <label htmlFor={`f-${k}`}>{label}</label>
      <textarea id={`f-${k}`} data-kept="" rows={3} maxLength={max} value={val(k)} onChange={(e) => set(k, e.target.value)}
        aria-invalid={!!errs[k] || undefined} aria-describedby={[hint && `h-${k}`, errs[k] && `e-${k}`].filter(Boolean).join(" ") || undefined} />
      {hint && <p className="hint" id={`h-${k}`}>{hint}</p>}
      {err(k)}
    </div>
  );
  // data-kept on each answer: the answers are kept in this browser as they are given, so a reload for an app update
  // loses none of them (lib/app-update.ts).
  const radios = (k: EnrolField, label: string, options: readonly string[], names: Record<string, string>, row = false) => (
    <fieldset className="field" data-kept="">
      <legend>{label}</legend>
      <div className={`choices${row ? " choices-row" : ""}`}>
        {options.map((o) => (
          <label className="choice" key={o}>
            <input type="radio" name={k} value={o} checked={val(k) === o} onChange={() => { set(k, o); if (k === "language") setLangChosen(true); }} />
            <span>{names[o]}</span>
          </label>
        ))}
      </div>
      {err(k)}
    </fieldset>
  );

  // Only on the labs step: it reads today's date, which must not happen while the page is pre-built.
  const labsOld = step === "labs" && !file && labsMissingOrOld(val("labs_date"), LAB_KEYS.map((k) => val(k)));
  const conditions = (a.conditions as string[]) ?? [];

  return (
    <div className="wizard" ref={top}>
      <h1>{t.title}</h1>
      <p className="wizard-intro">{t.intro}</p>
      {enrolled && step !== "account" && <p className="form-done">{t.errors.alreadyActive} <Link href={`/${lang}/app`}>{t.openApp}</Link></p>}
      <ol className="wizard-steps" aria-label={fill(t.stepOf, { n: String(index + 1), total: String(STEPS.length) })}>
        {STEPS.map((s, i) => (
          <li key={s} aria-current={s === step ? "step" : undefined} className={i < index ? "done" : undefined}>
            <span className="wizard-num">{i + 1}</span><span className="wizard-name">{t.steps[s]}</span>
          </li>
        ))}
      </ol>
      <p className="wizard-count">{fill(t.stepOf, { n: String(index + 1), total: String(STEPS.length) })}: <strong>{t.steps[step]}</strong></p>

      {/* data-unsent: a picked report or a send in progress would be lost if the page reloaded for an update now. */}
      <form className="form" onSubmit={step === "account" ? send : next} noValidate data-unsent={file || busy ? "" : undefined}>
        {alert && <p className="form-alert" role="alert">{alert}</p>}

        {step === "consent" && (<>
          {demo && <p className="form-alert">{t.demo.note}</p>}
          <p>{t.consentIntro}</p>
          <ul className="icon-list consent-points">
            {t.consentPoints.map((point, i) => (demo && i === APPROVAL_POINT ? t.demo.consentApproval : point)).map((p, i) => {
              const [head, rest] = gist(p);
              return <li key={p}><Icon name={CONSENT_ICONS[i] ?? "check"} /><span>{head && <><strong>{head}</strong> </>}{rest}</span></li>;
            })}
          </ul>
          <div className="field" data-kept="">
            <label className="consent">
              <input type="checkbox" checked={a.consent === true} disabled={demo === null}
                onChange={(e) => { set("consent", e.target.checked); setConsentDemo(e.target.checked && demo === true); }} aria-invalid={!!errs.consent || undefined} />
              <span>{t.consentCheck}</span>
            </label>
            {err("consent")}
          </div>
        </>)}

        {step === "about" && (<>
          {input("name", t.name, { auto: "name", max: 100 })}
          <div className="field">
            <label htmlFor="f-phone">{t.phone}</label>
            <div className="phone">
              <span aria-hidden="true">+91</span>
              <input id="f-phone" data-kept="" type="tel" inputMode="tel" autoComplete="tel-national" maxLength={16} value={val("phone")}
                onChange={(e) => set("phone", e.target.value)} aria-invalid={!!errs.phone || undefined} aria-describedby="h-phone" />
            </div>
            <p className="hint" id="h-phone">{t.phoneHint}</p>
            {err("phone")}
          </div>
          {input("age", t.age, { inputMode: "numeric", short: true, max: 3 })}
          {radios("sex", t.sex, SEXES, t.sexes, true)}
          {radios("language", t.language, LANGS, LANG_NAMES, true)}
          <fieldset className="field" data-kept="">
            <legend>{t.programme}</legend>
            <div className="programme-picks">
              {MONTHS.map((m) => (
                <label className="choice programme-pick" key={m}>
                  <input type="radio" name="programme_months" value={m} checked={val("programme_months") === m} onChange={() => set("programme_months", m)} />
                  <span><strong>{t.months[m].title}</strong><br />{t.months[m].text}</span>
                </label>
              ))}
            </div>
            {err("programme_months")}
          </fieldset>
        </>)}

        {step === "health" && (<>
          <fieldset className="field" data-kept="">
            <legend>{t.conditions}</legend>
            <div className="choices">
              {CONDITIONS.map((c) => (
                <label className="choice" key={c}>
                  <input type="checkbox" checked={conditions.includes(c)}
                    onChange={(e) => set("conditions", e.target.checked ? [...conditions, c] : conditions.filter((x) => x !== c))} />
                  <span>{t.conditionNames[c]}</span>
                </label>
              ))}
            </div>
            {err("conditions")}
          </fieldset>
          {conditions.includes("other") && input("other_condition", t.otherCondition, { max: 200 })}
          {area("medications", t.medications, t.medicationsHint, 2000)}
          {input("allergies", t.allergies, { max: 500 })}
          <div className="grid-fields">
            {input("height_cm", t.height, { inputMode: "decimal", max: 6 })}
            {input("weight_kg", t.weight, { inputMode: "decimal", max: 6 })}
            {input("waist_cm", t.waist, { inputMode: "decimal", hint: t.waistHint, max: 6 })}
            {input("bp", `${t.bp} ${t.optional}`, { hint: t.bpHint, max: 15 })}
          </div>
          {area("history", t.history, t.historyHint)}
        </>)}

        {step === "labs" && (<>
          <p>{t.labsIntro}</p>
          {input("labs_date", t.labsDate, { type: "date", short: false })}
          <div className="grid-fields">
            {LAB_KEYS.map((k) => <div key={k}>{input(k, t.labNames[k], { inputMode: "decimal", max: 8 })}</div>)}
          </div>
          <div className="field">
            <label htmlFor="f-report">{t.upload}</label>
            <input id="f-report" type="file" accept={Object.keys(REPORT_TYPES).join(",")} onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
              aria-describedby="h-report" aria-invalid={!!fileErr || undefined} />
            <p className="hint" id="h-report">{t.uploadHint}</p>
            {fileErr && <p className="field-error">{fileErr}</p>}
            {reportAgain && !file && <p className="field-error" role="alert">{t.errors.reportAgain}</p>}
          </div>
          {labsOld && (
            <aside className="card suggested-tests">
              <h3>{t.suggestedTitle}</h3>
              <p>{t.suggestedIntro}</p>
              <ul>{t.suggestedTests.map((x) => <li key={x}>{x}</li>)}</ul>
            </aside>
          )}
        </>)}

        {step === "life" && (<>
          <div className="grid-fields">
            {input("wake", t.wake, { type: "time" })}
            {input("sleep", t.sleep, { type: "time" })}
          </div>
          {radios("diet_type", t.dietType, DIET_TYPES, t.dietTypes, true)}
          {input("region", t.region, { hint: t.regionHint, max: 80 })}
          <fieldset className="field">
            <legend>{t.mealsTitle}</legend>
            <p className="hint hint-top">{t.mealHint}</p>
            {input("meal_breakfast", t.mealBreakfast)}
            {input("meal_lunch", t.mealLunch)}
            {input("meal_snack", t.mealSnack)}
            {input("meal_dinner", t.mealDinner)}
            {input("tea_coffee", t.teaCoffee, { max: 200 })}
          </fieldset>
          {radios("activity", t.activity, ACTIVITY, t.activityLevels)}
          {input("activity_note", t.activityNote)}
          {input("work", t.work, { hint: t.workHint, max: 200 })}
          {input("minutes_per_day", t.minutes, { inputMode: "numeric", short: true, max: 3 })}
          {radios("smoking", t.smoking, SMOKING, t.smokingOptions, true)}
          {radios("alcohol", t.alcohol, ALCOHOL, t.alcoholOptions, true)}
          {area("goal", t.goal, t.goalHint, 300)}
          {area("notes", t.notes)}
        </>)}

        {step === "account" && (<>
          {sentTo ? <p className="form-done" role="status">{fill(t.checkEmail, { email: sentTo })}</p> : session ? (
            <p>{fill(t.signedInAs, { email: session.email })}{" "}
              <button type="button" className="link-button" onClick={() => supabaseClientArea().auth.signOut()}>{t.notYou}</button></p>
          ) : (<>
            <p>{t.accountIntro}</p>
            <h2 className="wizard-sub">{mode === "signup" ? t.createAccount : t.haveAccount}</h2>
            <div className="field">
              <label htmlFor="f-email">{t.email}</label>
              <input id="f-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="f-pass">{t.password}</label>
              <PasswordInput lang={lang} id="f-pass" autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password}
                onChange={(e) => setPassword(e.target.value)} aria-describedby={mode === "signup" ? "h-pass" : undefined} />
              {mode === "signup" && <p className="hint" id="h-pass">{t.passwordHint}</p>}
            </div>
            <p><button type="button" className="link-button" onClick={() => { setMode(mode === "signup" ? "login" : "signup"); setAlert(""); }}>
              {mode === "signup" ? t.toLogin : t.toSignup}</button></p>
          </>)}
        </>)}

        <div className="wizard-nav">
          {index > 0 && <button type="button" className="button" onClick={() => go(STEPS[index - 1])} disabled={busy}>{t.back}</button>}
          {!(step === "account" && sentTo) && (
            <button className="button button-primary" disabled={busy}>
              {step === "account" ? (busy ? t.submitting : t.submit) : t.next}
            </button>
          )}
        </div>
        <p className="hint wizard-saved">{t.saved}</p>
      </form>
    </div>
  );
}
