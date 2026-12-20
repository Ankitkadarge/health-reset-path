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
  type Dict,
  type SourceKey,
} from "@/lib/i18n";
import { PRIVACY } from "@/lib/privacy";

// The programme card we suggest for most people (shown as "Recommended", never as "most popular").
const RECOMMENDED_MONTHS = 6;

function Lamp({ size = 28 }: { size?: number }) {
  // Health Reset Path mark: a clay lamp.
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="lamp">
      <path className="lamp-flame" d="M16 3c3 4.5 4.6 7.4 4.6 10a4.6 4.6 0 0 1-9.2 0C11.4 10.4 13 7.5 16 3Z" />
      <path className="lamp-bowl" d="M3 18h26c-1.2 6-6.4 10-13 10S4.2 24 3 18Z" />
    </svg>
  );
}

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
function Figures({ items }: { items: Dict["mets"]["risk"] }) {
  return (
    <ul className="figures">
      {items.map((f, i) => (
        <li key={i}>
          <span className="figure-value" aria-hidden="true">
            {f.value}
          </span>
          <span className="figure-text">{f.text}</span>
        </li>
      ))}
    </ul>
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
          <Link href={`/${lang}`} className="brand">
            <Lamp />
            <span>Health Reset Path</span>
          </Link>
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
              <div className="hero-actions">
                <Link className="button button-primary button-lg" href={`/${lang}/start`}>
                  {t.cta}
                </Link>
                <Link className="hero-login" href={`/${lang}/login`}>
                  {t.hero.login}
                </Link>
              </div>
              <p className="no-app">{t.hero.noApp}</p>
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
              {t.mets.intro.map((p, i) => (
                <p key={i} className={i === 0 ? "section-intro" : undefined}>
                  {p}
                </p>
              ))}
            </div>

            <div className="mets-risk">
              <h3 className="mini-title">{t.mets.riskTitle}</h3>
              <Figures items={t.mets.risk} />
              <Source k="trims" label={t.sourceLabel} />
            </div>

            <div className="card mets-check">
              <h3>{t.mets.checkTitle}</h3>
              <p>{t.mets.checkLead}</p>
              <p className="criteria-label">{t.mets.essentialLabel}</p>
              <p className="criteria-essential">{t.mets.essential}</p>
              <p className="criteria-label">{t.mets.plusLabel}</p>
              <ul className="criteria-list">
                {t.mets.plus.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
              <p className="note-box">{t.mets.note}</p>
            </div>

            <div className="mets-india">
              <h3 className="mini-title">{t.mets.indiaTitle}</h3>
              <Figures items={t.mets.india} />
              <Source k="indiab" label={t.sourceLabel} />
            </div>
          </div>
        </section>

        <section className="band" aria-labelledby="steps-title">
          <div className="wrap steps steps-4">
            <h2 id="steps-title">{t.steps.title}</h2>
            <ol>
              {t.steps.items.map((s, i) => (
                <li key={i} className="card">
                  <span className="step-n" aria-hidden="true">{i + 1}</span>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </li>
              ))}
            </ol>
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
                  <h3>{f.title}</h3>
                  <p>{f.body}</p>
                  <Source k={f.source} label={t.sourceLabel} />
                </li>
              ))}
            </ul>
            <div className="why-answer">
              <h3>{t.why.answerTitle}</h3>
              <ul className="tick-list">
                {t.why.answer.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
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
                  <h3>{g.title}</h3>
                  <p>{g.body}</p>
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
                {CONDITIONS.filter((c) => c !== "other").map((c) => (
                  <li key={c}>{t.conditions[c]}</li>
                ))}
              </ul>
            </div>
            <div className="who-notes">
              <p>{t.who.note}</p>
              <p>
                {t.who.programme} <a href="#join">{t.who.programmeLink}</a>
              </p>
            </div>
          </div>
        </section>

        <section className="band band-dark" aria-labelledby="safety-title">
          <div className="wrap safety">
            <h2 id="safety-title">{t.safety.title}</h2>
            <ul>
              {t.safety.items.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* id="join" stays so older links to the sign-up form still land here. */}
        <section id="join" className="band" aria-labelledby="programmes-title">
          <div className="wrap programmes">
            <h2 id="programmes-title">{t.programmes.title}</h2>
            <p className="section-intro">{t.programmes.lead}</p>
            <ul className="programme-list">
              {t.programmes.plans.map((p, i) => {
                const months = PROGRAMME_MONTHS[i];
                const recommended = months === RECOMMENDED_MONTHS;
                return (
                  <li key={months} className={recommended ? "card programme programme-rec" : "card programme"}>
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
              <ul className="tick-list">
                {t.programmes.includes.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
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
