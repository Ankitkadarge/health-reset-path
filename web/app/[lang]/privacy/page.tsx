import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LANGS, LANG_NAMES, isLang } from "@/lib/i18n";
import { PRIVACY } from "@/lib/privacy";

export async function generateMetadata({ params }: PageProps<"/[lang]/privacy">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  return {
    title: `${PRIVACY[lang].title} · Health Reset Path`,
    alternates: { languages: Object.fromEntries(LANGS.map((l) => [l, `/${l}/privacy`])) },
  };
}

export default async function Privacy({ params }: PageProps<"/[lang]/privacy">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const p = PRIVACY[lang];
  return (
    <>
      <header className="top">
        <div className="wrap top-inner">
          <Link href={`/${lang}`} className="brand"><span>Health Reset Path</span></Link>
          <nav className="langs" aria-label="Language / भाषा / ಭಾಷೆ">
            {LANGS.map((l) => (
              <Link key={l} href={`/${l}/privacy`} lang={l} hrefLang={l} aria-current={l === lang ? "page" : undefined}>
                {LANG_NAMES[l]}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="band">
        <article className="wrap privacy">
          <h1>{p.title}</h1>
          {p.sections.map((s) => (
            <section key={s.h}>
              <h2>{s.h}</h2>
              {s.p.map((t, i) => <p key={i}>{t}</p>)}
            </section>
          ))}
          <p className="foot-small">{p.updated}</p>
          <p><Link href={`/${lang}`}>{p.back}</Link></p>
        </article>
      </main>
    </>
  );
}
