// Top bar for the inner pages: brand and language switch (keeps the same page).
import Link from "next/link";
import { LANGS, LANG_NAMES, type Lang } from "@/lib/i18n";

export function SiteHeader({ lang, path }: { lang: Lang; path: string }) {
  return (
    <header className="top">
      <div className="wrap top-inner">
        <Link href={`/${lang}`} className="brand"><span>Health Reset Path</span></Link>
        <nav className="langs" aria-label="Language / भाषा / ಭಾಷೆ">
          {LANGS.map((l) => (
            <Link key={l} href={`/${l}${path}`} lang={l} hrefLang={l} aria-current={l === lang ? "page" : undefined}>
              {LANG_NAMES[l]}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
