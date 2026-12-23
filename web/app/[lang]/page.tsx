// The landing page. Built around one example day with Saathi (the hero), then how the service works, the clinician's
// approval, why daily support matters, the goals, the safety promises and the programmes.
// Everything is rendered on the server and works without JavaScript; two small client parts add the day's autoplay
// (DayPlayer) and the phone's bottom button (Dock). Styles: _landing/landing.css (all classes start with lp-).
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CONDITIONS, DICTS, LANGS, LANG_NAMES, SOURCES, isLang, type Condition, type SourceKey } from "@/lib/i18n";
import { APPROVAL_CLAIMS, LANDING } from "@/lib/landing-i18n";
import { PRIVACY } from "@/lib/privacy";
import { urgentReply } from "@/lib/saathi/redflags";
import logo from "@/public/logo.png";
import { Icon, type IconName } from "./Icon";
import { Approval } from "./_landing/Approval";
import { DemoNote, demoPlansOn } from "./_landing/DemoNote";
import { DayStage } from "./_landing/DayStage";
import { Dock } from "./_landing/Dock";
import { IndiaDots } from "./_landing/IndiaDots";
import { Programmes } from "./_landing/Programmes";
import { anek } from "./_landing/fonts";
import "./_landing/landing.css";

// One icon per list item, in the order the lists have in lib/i18n.ts (the same in every language).
const HERO_ICONS: IconName[] = ["clinician", "chat"];
const PART_ICONS: IconName[] = ["waist", "sugar", "pressure", "bloodTest"];
const CRITERIA_ICONS: IconName[] = ["bloodTest", "bloodTest", "pressure", "sugar"];
const WHY_ICONS: IconName[] = ["twoWay", "person", "language", "team"];
const GOAL_ICONS: IconName[] = ["walk", "scale", "fibre", "kadhai", "salt", "fish", "noSmoking"];
const SAFETY_ICONS: IconName[] = ["approved", "pill", "call", "lock"];
const INCLUDES_ICONS: IconName[] = ["approved", "chat", "calendar", "team"];
type ShownCondition = Exclude<Condition, "other">;
const CONDITION_ICONS: Record<ShownCondition, IconName> = {
  type2_diabetes: "sugar",
  prediabetes: "sugarLevel",
  obesity: "scale",
  thyroid: "thyroid",
  high_bp: "pressure",
  high_cholesterol: "bloodTest",
  pcos: "female",
};

// Small citation line under a fact. Citations stay in English on every language page.
function Source({ k, label }: { k: SourceKey; label: string }) {
  const s = SOURCES[k];
  return (
    <p className="lp-source">
      {label}:{" "}
      {s.href ? (
        <a href={s.href} lang="en">
          {s.cite}
        </a>
      ) : (
        <span lang="en">{s.cite}</span>
      )}
    </p>
  );
}

// "Two-way: she asks, listens and replies." → the words before the colon in bold, so the list can be skimmed.
function Lead({ text }: { text: string }) {
  const at = text.indexOf(":");
  if (at < 1) return <span>{text}</span>;
  return (
    <span>
      <b>{text.slice(0, at)}</b>
      {text.slice(at)}
    </span>
  );
}

export default async function Page({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = DICTS[lang];
  const L = LANDING[lang];
  const start = `/${lang}/start`;
  // Demo mode: first plans reach people before a clinician reviews them. This note then goes next to each of the
  // page's "a clinician approves" promises (DemoNote.tsx).
  const note = (await demoPlansOn()) ? <DemoNote text={L.demoNote} /> : null;

  return (
    <div className={`lp ${anek.variable}`}>
      <a className="lp-skip" href="#lp-main">
        {L.skip}
      </a>

      <header className="lp-top">
        <div className="lp-wrap lp-top-in">
          <Link href={`/${lang}`} className="lp-brand">
            <Image src={logo} alt="" className="lp-brand-logo" loading="eager" />
            <span>Health Reset Path</span>
          </Link>
          <nav className="lp-langs" aria-label="Language / भाषा / ಭಾಷೆ">
            {LANGS.map((l) => (
              <Link key={l} href={`/${l}`} lang={l} hrefLang={l} aria-current={l === lang ? "page" : undefined}>
                {LANG_NAMES[l]}
              </Link>
            ))}
          </nav>
          <Link className="lp-top-login" href={`/${lang}/login`}>
            {t.login}
          </Link>
          <Link className="lp-btn lp-btn-sm lp-top-cta" href={start}>
            {t.cta}
          </Link>
        </div>
      </header>

      <main id="lp-main">
        <section className="lp-hero" aria-labelledby="lp-hero-title">
          <div className="lp-wrap lp-hero-grid">
            <div className="lp-hero-copy">
              <h1 id="lp-hero-title" className="lp-display">
                {t.hero.title}
              </h1>
              <p className="lp-lead">{t.hero.lead}</p>
              <ul className="lp-points">
                {t.hero.points.map((p, i) => (
                  <li key={i}>
                    <Icon name={HERO_ICONS[i]} />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
              <div className="lp-cta-row" id="lp-hero-cta">
                <Link className="lp-btn lp-btn-lg" href={start}>
                  {t.cta}
                </Link>
                <Link className="lp-link" href={`/${lang}/login`}>
                  {t.hero.login}
                </Link>
              </div>
              <p className="lp-noapp">
                <Icon name="phone" />
                {t.hero.noApp}
              </p>
              {note}
            </div>
            <DayStage id="lp-day" L={L.day} saathi={t.saathi} meal={L.meal} />
          </div>
        </section>

        <section className="lp-who" aria-labelledby="lp-who-title">
          <div className="lp-wrap lp-who-grid">
            <h2 id="lp-who-title" className="lp-who-title">
              {t.who.title}
            </h2>
            <ul className="lp-tags">
              {CONDITIONS.filter((c): c is ShownCondition => c !== "other").map((c) => (
                <li key={c}>
                  <Icon name={CONDITION_ICONS[c]} />
                  {t.conditions[c]}
                </li>
              ))}
            </ul>
            <p className="lp-who-note">
              {t.who.note} {t.who.programme} <a href="#programmes">{t.who.programmeLink}</a>
            </p>
          </div>
        </section>

        {/* Steps 3 and 4 repeat for the whole programme: the loop under them says so. */}
        <section className="lp-sec lp-how" aria-labelledby="lp-how-title">
          <div className="lp-wrap">
            <h2 id="lp-how-title" className="lp-h2">
              {t.steps.title}
            </h2>
            <ol className="lp-path">
              {t.steps.items.map((s, i) => (
                <li key={i} className="lp-step">
                  <span className="lp-node" aria-hidden="true">
                    {i + 1}
                  </span>
                  <h3 className="lp-h3">{s.title}</h3>
                  <p>{s.body}</p>
                  {i === APPROVAL_CLAIMS.step && note}
                </li>
              ))}
            </ol>
            <p className="lp-loop">
              <Icon name="repeat" />
              <span>{t.steps.loop}</span>
            </p>
          </div>
        </section>

        <Approval A={L.approve} note={note} />

        <section className="lp-sec lp-why" aria-labelledby="lp-why-title">
          <div className="lp-wrap lp-why-grid">
            <div className="lp-why-head">
              <h2 id="lp-why-title" className="lp-h2">
                {t.why.title}
              </h2>
              <p className="lp-lead">{t.why.lead}</p>
            </div>
            <div className="lp-facts">
              {t.why.facts.map((f, i) => (
                <div key={i} className="lp-fact">
                  <h3 className="lp-h3">{f.title}</h3>
                  <p>{f.body}</p>
                  <Source k={f.source} label={t.sourceLabel} />
                </div>
              ))}
            </div>
            <div className="lp-answer">
              <h3 className="lp-h3">{t.why.answerTitle}</h3>
              <ul className="lp-answer-list">
                {t.why.answer.map((a, i) => (
                  <li key={i}>
                    <Icon name={WHY_ICONS[i]} />
                    <Lead text={a} />
                  </li>
                ))}
              </ul>
              <p className="lp-small">{t.why.trims}</p>
              <Source k="trims" label={t.sourceLabel} />
            </div>
          </div>
        </section>

        <section className="lp-sec lp-india" aria-labelledby="lp-india-title">
          <div className="lp-wrap lp-india-grid">
            <div className="lp-india-head">
              <h2 id="lp-india-title" className="lp-h2">
                {L.india.title}
              </h2>
              <Source k="indiab" label={t.sourceLabel} />
            </div>
            <IndiaDots diabetes={L.india.diabetes} pre={L.india.pre} note={L.india.dotNote} />
            <details className="lp-mets">
              <summary>
                <span>{t.mets.title}</span>
                <Icon name="chevron" />
              </summary>
              <div className="lp-mets-body">
                <p>{t.mets.intro[0]}</p>
                <ul className="lp-mets-parts" aria-hidden="true">
                  {t.mets.parts.map((label, i) => (
                    <li key={i}>
                      <Icon name={PART_ICONS[i]} />
                      <span>{label}</span>
                    </li>
                  ))}
                </ul>
                {t.mets.intro.slice(1).map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
                <h3 className="lp-h3">{t.mets.riskTitle}</h3>
                <ul className="lp-mets-risk">
                  {t.mets.risk.map((f, i) => (
                    <li key={i}>
                      <b aria-hidden="true">{f.value}</b>
                      <span>{f.text}</span>
                    </li>
                  ))}
                </ul>
                <Source k="trims" label={t.sourceLabel} />
                <h3 className="lp-h3">{t.mets.checkTitle}</h3>
                <p>{t.mets.checkLead}</p>
                <p className="lp-crit-label">{t.mets.essentialLabel}</p>
                <p className="lp-crit lp-crit-must">
                  <Icon name="waist" />
                  <span>{t.mets.essential}</span>
                </p>
                <p className="lp-crit-label">{t.mets.plusLabel}</p>
                <ul className="lp-crit-list">
                  {t.mets.plus.map((p, i) => (
                    <li key={i} className="lp-crit">
                      <Icon name={CRITERIA_ICONS[i]} />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
                <p className="lp-note">
                  <Icon name="clinician" />
                  <span>{t.mets.note}</span>
                </p>
              </div>
            </details>
          </div>
        </section>

        <section className="lp-sec lp-goals" aria-labelledby="lp-goals-title">
          <div className="lp-wrap lp-goals-grid">
            <div className="lp-goals-head">
              <h2 id="lp-goals-title" className="lp-h2">
                {t.goals.title}
              </h2>
              <p>{t.goals.lead}</p>
              <p className="lp-goals-own">{t.goals.own}</p>
              <Source k="trims" label={t.sourceLabel} />
            </div>
            <ul className="lp-goals-list">
              {t.goals.items.map((g, i) => (
                <li key={i}>
                  <Icon name={GOAL_ICONS[i]} />
                  <div>
                    <h3 className="lp-h3">{g.title}</h3>
                    <p>{g.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="lp-sec lp-safety" aria-labelledby="lp-safety-title">
          <div className="lp-wrap lp-safety-grid">
            <div>
              <h2 id="lp-safety-title" className="lp-h2">
                {t.safety.title}
              </h2>
              <ul className="lp-promises">
                {t.safety.items.map((s, i) => (
                  <li key={i}>
                    <Icon name={SAFETY_ICONS[i]} />
                    <span>{s}</span>
                    {i === APPROVAL_CLAIMS.promise && note}
                  </li>
                ))}
              </ul>
            </div>
            {/* Saathi's real reply to warning signs (lib/saathi/redflags.ts), so this example never drifts from it. */}
            <figure className="lp-alarm">
              <figcaption className="lp-alarm-title">{L.alarm.title}</figcaption>
              <div className="lp-alarm-chat">
                <p className="lp-alarm-me">
                  <span className="lp-vh">{L.day.client}: </span>
                  {L.alarm.me}
                </p>
                <p className="lp-alarm-saathi">
                  <span className="lp-vh">{t.saathi}: </span>
                  {urgentReply(lang)}
                </p>
              </div>
              <p className="lp-alarm-alert">
                <span className="lp-pulse" aria-hidden="true" />
                {L.alarm.alert}
              </p>
            </figure>
          </div>
        </section>

        <section id="programmes" className="lp-sec lp-programmes" aria-labelledby="lp-prog-title">
          {/* id="join": the sign-up form used to be here, so older links to it land on the programme choices. */}
          <div id="join" className="lp-wrap lp-prog-grid">
            <div className="lp-prog-head">
              <h2 id="lp-prog-title" className="lp-h2">
                {t.programmes.title}
              </h2>
              <p>{t.programmes.lead}</p>
              <h3 className="lp-h3 lp-inc-title">{t.programmes.includesTitle}</h3>
              <ul className="lp-includes">
                {t.programmes.includes.map((s, i) => (
                  <li key={i}>
                    <Icon name={INCLUDES_ICONS[i]} />
                    <span>{s}</span>
                    {i === APPROVAL_CLAIMS.include && note}
                  </li>
                ))}
              </ul>
            </div>
            <Programmes lang={lang} P={t.programmes} pick={L.programmes.pick} />
          </div>
        </section>

        <section className="lp-closing" aria-labelledby="lp-closing-title">
          <div className="lp-closing-sky" aria-hidden="true">
            <span className="lp-arc" />
            <span className="lp-sunrise" />
          </div>
          <div className="lp-wrap lp-closing-in">
            <h2 id="lp-closing-title" className="lp-h2">
              {L.closing.title}
            </h2>
            <p className="lp-lead">{L.closing.body}</p>
            {note}
            <div className="lp-cta-row" id="lp-closing-cta">
              <Link className="lp-btn lp-btn-lg" href={start}>
                {t.cta}
              </Link>
              <Link className="lp-link" href={`/${lang}/login`}>
                {t.hero.login}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-foot" id="lp-foot">
        <div className="lp-wrap lp-foot-in">
          <p className="lp-foot-brand">
            <Image src={logo} alt="" className="lp-brand-logo" />
            <span>Health Reset Path</span>
          </p>
          <p className="lp-foot-text">{t.footer}</p>
          <ul className="lp-foot-links">
            <li>
              <Link href={`/${lang}/privacy`}>{PRIVACY[lang].link}</Link>
            </li>
            <li>
              <Link href={`/${lang}/login`}>{t.login}</Link>
            </li>
          </ul>
          <p className="lp-foot-small">© Health Reset Path</p>
        </div>
      </footer>

      <Dock href={start} label={t.cta} watch="lp-hero-cta lp-closing-cta lp-foot" />
    </div>
  );
}
