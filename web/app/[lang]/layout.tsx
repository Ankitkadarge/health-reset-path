import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Amaranth, Baloo_2, Baloo_Tamma_2, Noto_Sans_Devanagari, Noto_Sans_Kannada, Source_Sans_3 } from "next/font/google";
import { DICTS, LANGS, isLang } from "@/lib/i18n";
import { CLIENT } from "@/lib/client-i18n";
import { UpdateCheck } from "../UpdateCheck";
import "../tokens.css";
import "../globals.css";

// Headings: Amaranth 700. Body: Source Sans 3. Neither has Hindi or Kannada letters,
// so Baloo (headings) and Noto (body) cover those scripts. Browsers only download
// the script files a page actually uses.
const amaranth = Amaranth({ subsets: ["latin"], weight: ["400", "700"], variable: "--f-amaranth", display: "swap" });
const source = Source_Sans_3({ subsets: ["latin"], weight: ["400", "600", "800", "900"], variable: "--f-source", display: "swap" });
const baloo = Baloo_2({ subsets: ["devanagari"], variable: "--f-head", display: "swap", preload: false });
const balooKn = Baloo_Tamma_2({ subsets: ["kannada"], variable: "--f-head-kn", display: "swap", preload: false });
const notoDeva = Noto_Sans_Devanagari({ subsets: ["devanagari"], variable: "--f-body-hi", display: "swap", preload: false });
const notoKn = Noto_Sans_Kannada({ subsets: ["kannada"], variable: "--f-body-kn", display: "swap", preload: false });

export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = DICTS[lang];
  return {
    title: t.meta.title,
    description: t.meta.description,
    alternates: { languages: Object.fromEntries(LANGS.map((l) => [l, `/${l}`])) },
    // Lets phones keep the app on the home screen (see manifest.webmanifest/route.ts).
    manifest: `/${lang}/manifest.webmanifest`,
    appleWebApp: { capable: true, title: "Health Reset", statusBarStyle: "default" },
  };
}

export const viewport: Viewport = { themeColor: "#000000" };

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const fonts = [amaranth, source, baloo, balooKn, notoDeva, notoKn].map((f) => f.variable).join(" ");
  return (
    <html lang={lang} className={fonts}>
      <body>
        {children}
        {/* Reloads a page left open across an update (see UpdateCheck.tsx), and says when a page restarted to reconnect. */}
        <UpdateCheck note={CLIENT[lang].errors.updated} restartNote={CLIENT[lang].errors.restarted} />
      </body>
    </html>
  );
}
