import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  CONDITIONS,
  DICTS,
  LANGS,
  LANG_NAMES,
  PROGRAMME_MONTHS,
  SOURCES,
  isLang,
  type Condition,
  type Dict,
  type SourceKey,
} from "@/lib/i18n";
import { PRIVACY } from "@/lib/privacy";
import { Brand } from "./Brand";
import { Icon, type IconName } from "./Icon";

// The programme card we suggest for most people (shown as "Recommended", never as "most popular").
const RECOMMENDED_MONTHS = 6;

// One icon per list item, in the order the lists have in lib/i18n.ts (the same in every language).
const HERO_ICONS: IconName[] = ["clinician", "chat"];
const PART_ICONS: IconName[] = ["waist", "sugar", "pressure", "bloodTest"];
const RISK_ICONS: IconName[] = ["heart", "sugar"];
const INDIA_ICONS: IconName[] = ["sugar", "sugarLevel"];
const CRITERIA_ICONS: IconName[] = ["bloodTest", "bloodTest", "pressure", "sugar"];
const STEP_ICONS: IconName[] = ["form", "clinician", "chat", "adjust"];
const FACT_ICONS: IconName[] = ["pill", "broadcast"];
const WHY_ICONS: IconName[] = ["twoWay", "person", "language", "team"];
const GOAL_ICONS: IconName[] = ["walk", "scale", "fibre", "kadhai", "salt", "fish", "noSmoking"];
const SAFETY_ICONS: IconName[] = ["approved", "pill", "call", "lock"];
const INCLUDES_ICONS: IconName[] = ["approved", "chat", "calendar", "team", "bloodTest"];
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
    <p className="source-line">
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

// Big numbers for sighted readers. Each sentence says the same in full,
// so screen readers skip the big number and read only the sentence.
function Figures({ items, icons }: { items: Dict["mets"]["risk"]; icons?: IconName[] }) {
  return (
    <ul className="figures">
      {items.map((f, i) => (
        <li key={i}>
          <span className="figure-value" aria-hidden="true">
            {icons && <Icon name={icons[i]} />}
            {f.value}
          </span>
          <span className="figure-text">{f.text}</span>
        </li>
      ))}
    </ul>
  );
}

// A list with a picture in place of each bullet. The pictures are hidden from screen readers.
function IconList({ items, icons, className }: { items: string[]; icons: IconName[]; className?: string }) {
  return (
    <ul className={className ? `icon-list ${className}` : "icon-list"}>
      {items.map((text, i) => (
        <li key={i}>
          <Icon name={icons[i]} />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );
}

// One step of "How it works": a numbered circle with a picture, then the words.
function Step({ n, icon, item }: { n: number; icon: IconName; item: Dict["steps"]["items"][number] }) {
  return (
    <li className="flow-step">
      <span className="flow-node" aria-hidden="true">
        <Icon name={icon} />
        <span className="flow-n">{n}</span>
      </span>
      <div>
        <h3>{item.title}</h3>
        <p>{item.body}</p>
      </div>
    </li>
  );
}

// 12 small blocks, one per month, filled for the length of the programme.
// The card already says "3 months" in words, so this is hidden from screen readers.
function MonthMeter({ months }: { months: number }) {
  return (
    <div className="month-meter" aria-hidden="true">
      {Array.from({ length: 12 }, (_, m) => (
        <span key={m} className={m < months ? "on" : undefined} />
      ))}
    </div>
  );
}

export default async function Page({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = DICTS[lang];

  return (
    <>
      <header className="top">
        <div className="wrap top-inner">
          <Brand lang={lang} />
          <nav className="langs" aria-label="Language / भाषा / ಭಾಷೆ">
            {LANGS.map((l) => (
              <Link key={l} href={`/${l}`} lang={l} hrefLang={l} aria-current={l === lang ? "page" : undefined}>
                {LANG_NAMES[l]}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main>
        <section className="band band-hero" aria-labelledby="hero-title">
          <div className="wrap hero">
            <div className="hero-text">
              <h1 id="hero-title">{t.hero.title}</h1>
              <p className="lead">{t.hero.lead}</p>
              <IconList items={t.hero.points} icons={HERO_ICONS} className="hero-points" />
              <div className="hero-actions">
                <Link className="button button-primary button-lg" href={`/${lang}/start`}>
                  {t.cta}
                </Link>
                <Link className="hero-login" href={`/${lang}/login`}>
                  {t.hero.login}
                </Link>
              </div>
              <p className="no-app">
                <Icon name="phone" />
                {t.hero.noApp}
              </p>
            </div>

            <div className="chat-wrap">
              <Image className="saathi-photo" src="/saathi-cutout.png" alt="" width={480} height={559} sizes="170px" preload />
              <figure className="chat" aria-label={t.hero.chatLabel}>
                <figcaption className="chat-head">
                  <Image className="chat-avatar" src="/saathi.jpg" alt="" width={40} height={40} />
                  <span>{t.saathiCaption}</span>
                </figcaption>
                <ol className="chat-body">
                  {t.hero.chat.map((b, i) => (
                    <li key={i} className={`bubble bubble-${b.from}`} style={{ "--i": i } as React.CSSProperties}>
                      {b.text}
                    </li>
                  ))}
                </ol>
              </figure>
            </div>
          </div>
        </section>

        <section className="band band-tint" aria-labelledby="mets-title">
          <div className="wrap mets">
            <div className="mets-intro">
              <h2 id="mets-title">{t.mets.title}</h2>
              <p className="section-intro">{t.mets.intro[0]}</p>
              {/* The 4 risks the sentence above names, as pictures. Screen readers already heard them. */}
              <ul className="mets-parts" aria-hidden="true">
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
            </div>

            <div className="mets-risk">
              <h3 className="mini-title">{t.mets.riskTitle}</h3>
              <Figures items={t.mets.risk} icons={RISK_ICONS} />
              <Source k="trims" label={t.sourceLabel} />
            </div>

            <div className="card mets-check">
              <h3>{t.mets.checkTitle}</h3>
              <p>{t.mets.checkLead}</p>
              <p className="criteria-label">{t.mets.essentialLabel}</p>
              <p className="criteria-essential">
                <Icon name="waist" />
                <span>{t.mets.essential}</span>
              </p>
              <p className="criteria-label">{t.mets.plusLabel}</p>
              <IconList items={t.mets.plus} icons={CRITERIA_ICONS} className="criteria-list" />
              <p className="note-box">
                <Icon name="clinician" />
                <span>{t.mets.note}</span>
              </p>
            </div>

            <div className="mets-india">
              <h3 className="mini-title">{t.mets.indiaTitle}</h3>
              <Figures items={t.mets.india} icons={INDIA_ICONS} />
              <Source k="indiab" label={t.sourceLabel} />
            </div>
          </div>
        </section>

        {/* Steps 3 and 4 sit inside a loop: they repeat for the whole programme. */}
        <section className="band" aria-labelledby="steps-title">
          <div className="wrap">
            <h2 id="steps-title">{t.steps.title}</h2>
            <div className="flow">
              <ol className="flow-list">
                {t.steps.items.slice(0, 2).map((s, i) => (
                  <Step key={i} n={i + 1} icon={STEP_ICONS[i]} item={s} />
                ))}
              </ol>
              <div className="flow-loop">
                <ol className="flow-list" start={3}>
                  {t.steps.items.slice(2).map((s, i) => (
                    <Step key={i} n={i + 3} icon={STEP_ICONS[i + 2]} item={s} />
                  ))}
                </ol>
                <p className="flow-loop-label">
                  <Icon name="repeat" />
                  <span>{t.steps.loop}</span>
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="band band-dark" aria-labelledby="why-title">
          <div className="wrap why">
            <div className="why-intro">
              <h2 id="why-title">{t.why.title}</h2>
              <p>{t.why.lead}</p>
            </div>
            <ul className="why-facts">
              {t.why.facts.map((f, i) => (
                <li key={i}>
                  <Icon name={FACT_ICONS[i]} />
                  <h3>{f.title}</h3>
                  <p>{f.body}</p>
                  <Source k={f.source} label={t.sourceLabel} />
                </li>
              ))}
            </ul>
            <div className="why-answer">
              <h3>{t.why.answerTitle}</h3>
              <IconList items={t.why.answer} icons={WHY_ICONS} />
              <p>{t.why.trims}</p>
              <Source k="trims" label={t.sourceLabel} />
            </div>
          </div>
        </section>

        <section className="band" aria-labelledby="goals-title">
          <div className="wrap goals">
            <div className="goals-intro">
              <h2 id="goals-title">{t.goals.title}</h2>
              <p>{t.goals.lead}</p>
              <p className="goals-own">{t.goals.own}</p>
              <Source k="trims" label={t.sourceLabel} />
            </div>
            <ul className="goals-list">
              {t.goals.items.map((g, i) => (
                <li key={i}>
                  <Icon name={GOAL_ICONS[i]} />
                  <div>
                    <h3>{g.title}</h3>
                    <p>{g.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="band band-tint" aria-labelledby="who-title">
          <div className="wrap who">
            <div>
              <h2 id="who-title">{t.who.title}</h2>
              <ul className="tags">
                {CONDITIONS.filter((c): c is ShownCondition => c !== "other").map((c) => (
                  <li key={c}>
                    <Icon name={CONDITION_ICONS[c]} />
                    {t.conditions[c]}
                  </li>
                ))}
              </ul>
            </div>
            <div className="who-notes">
              <p>{t.who.note}</p>
              <p className="who-programme">
                <Icon name="months" />
                <span>
                  {t.who.programme} <a href="#programmes">{t.who.programmeLink}</a>
                </span>
              </p>
            </div>
          </div>
        </section>

        <section className="band band-dark" aria-labelledby="safety-title">
          <div className="wrap safety">
            <h2 id="safety-title">{t.safety.title}</h2>
            <IconList items={t.safety.items} icons={SAFETY_ICONS} className="safety-list" />
          </div>
        </section>

        <section id="programmes" className="band" aria-labelledby="programmes-title">
          {/* id="join": the sign-up form used to be here, so older links to it land on the programme choices. */}
          <div id="join" className="wrap programmes">
            <h2 id="programmes-title">{t.programmes.title}</h2>
            <p className="section-intro">{t.programmes.lead}</p>
            <ul className="programme-list">
              {t.programmes.plans.map((p, i) => {
                const months = PROGRAMME_MONTHS[i];
                const recommended = months === RECOMMENDED_MONTHS;
                return (
                  <li key={months} className={recommended ? "card programme programme-rec" : "card programme"}>
                    <MonthMeter months={months} />
                    <h3>
                      <span className="programme-months">{p.label}</span>
                      <span className="visually-hidden">: </span>
                      {p.title}
                    </h3>
                    {recommended && <p className="programme-badge">{t.programmes.recommended}</p>}
                    <p>{p.body}</p>
                    <Link
                      className={recommended ? "button button-primary" : "button"}
                      href={`/${lang}/start?months=${months}`}
                    >
                      {p.button}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="programme-includes">
              <h3>{t.programmes.includesTitle}</h3>
              <IconList items={t.programmes.includes} icons={INCLUDES_ICONS} />
            </div>
          </div>
        </section>
      </main>

      <footer className="foot">
        <div className="wrap">
          <p>{t.footer}</p>
          <p className="foot-small">
            © Health Reset Path · <Link href={`/${lang}/privacy`}>{PRIVACY[lang].link}</Link> ·{" "}
            <Link href={`/${lang}/login`}>{t.login}</Link>
          </p>
        </div>
      </footer>
    </>
  );
}
