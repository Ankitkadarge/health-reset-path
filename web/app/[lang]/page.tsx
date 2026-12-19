import Link from "next/link";
import { notFound } from "next/navigation";
import { CONDITIONS, DICTS, LANGS, LANG_NAMES, isLang } from "@/lib/i18n";
import { SignupForm } from "./SignupForm";
import { SaathiAvatar, SaathiFigure } from "./Mascot";

function Lamp({ size = 28 }: { size?: number }) {
  // Reset Your Health mark: a clay lamp.
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="lamp">
      <path className="lamp-flame" d="M16 3c3 4.5 4.6 7.4 4.6 10a4.6 4.6 0 0 1-9.2 0C11.4 10.4 13 7.5 16 3Z" />
      <path className="lamp-bowl" d="M3 18h26c-1.2 6-6.4 10-13 10S4.2 24 3 18Z" />
    </svg>
  );
}

export default async function Page({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = DICTS[lang];

  return (
    <>
      <header className="top wrap">
        <Link href={`/${lang}`} className="brand">
          <Lamp />
          <span>Reset Your Health</span>
        </Link>
        <nav className="langs" aria-label="Language / भाषा / ಭಾಷೆ">
          {LANGS.map((l) => (
            <Link key={l} href={`/${l}`} lang={l} hrefLang={l} aria-current={l === lang ? "page" : undefined}>
              {LANG_NAMES[l]}
            </Link>
          ))}
        </nav>
      </header>

      <main>
        <section className="hero wrap">
          <div className="hero-text">
            <h1>{t.hero.title}</h1>
            <p className="lead">{t.hero.lead}</p>
            <div className="hero-actions">
              <a className="button" href="#join">{t.cta}</a>
              <span className="no-app">{t.hero.noApp}</span>
            </div>
          </div>

          <div className="chat-wrap">
          <SaathiFigure className="saathi-figure" />
          <figure className="chat" aria-label={t.hero.chatLabel}>
            <figcaption className="chat-head">
              <span className="chat-avatar"><SaathiAvatar size={40} /></span>
              <span>{t.saathi}</span>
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
        </section>

        <section className="steps wrap" aria-labelledby="steps-title">
          <h2 id="steps-title">{t.steps.title}</h2>
          <ol>
            {t.steps.items.map((s, i) => (
              <li key={i}>
                <span className="step-n" aria-hidden="true">{i + 1}</span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="who wrap" aria-labelledby="who-title">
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
            <p>{t.who.programme}</p>
          </div>
        </section>

        <section className="safety" aria-labelledby="safety-title">
          <div className="wrap">
            <h2 id="safety-title">{t.safety.title}</h2>
            <ul>
              {t.safety.items.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
        </section>

        <section id="join" className="join wrap" aria-labelledby="join-title">
          <div className="join-intro">
            <h2 id="join-title">{t.form.title}</h2>
            <p>{t.form.lead}</p>
          </div>
          <SignupForm lang={lang} t={t.form} conditions={t.conditions} />
        </section>
      </main>

      <footer className="foot wrap">
        <p>{t.footer}</p>
        <p className="foot-small">© Reset Your Health</p>
      </footer>
    </>
  );
}
