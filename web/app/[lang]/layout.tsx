import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Baloo_2, Baloo_Tamma_2, Noto_Sans, Noto_Sans_Devanagari, Noto_Sans_Kannada } from "next/font/google";
import { DICTS, LANGS, isLang } from "@/lib/i18n";
import "../globals.css";

// Headings: Baloo (Ek Type), drawn for Indian scripts. Body: Noto Sans.
// Browsers only download the script files a page actually uses.
const baloo = Baloo_2({ subsets: ["latin", "devanagari"], variable: "--f-head", display: "swap" });
const balooKn = Baloo_Tamma_2({ subsets: ["kannada"], variable: "--f-head-kn", display: "swap", preload: false });
const noto = Noto_Sans({ subsets: ["latin"], variable: "--f-body", display: "swap" });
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
  };
}

export const viewport: Viewport = { themeColor: "#1d6b57" };

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const fonts = [baloo, balooKn, noto, notoDeva, notoKn].map((f) => f.variable).join(" ");
  return (
    <html lang={lang} className={fonts}>
      <body>{children}</body>
    </html>
  );
}
