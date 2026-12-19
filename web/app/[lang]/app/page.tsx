import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLang } from "@/lib/i18n";
import { CLIENT } from "@/lib/client-i18n";
import { SiteHeader } from "../SiteHeader";
import { ClientHome } from "./ClientHome";

export async function generateMetadata({ params }: PageProps<"/[lang]/app">): Promise<Metadata> {
  const { lang } = await params;
  return isLang(lang) ? { title: `${CLIENT[lang].app.planTitle} · Reset Your Health`, robots: { index: false } } : {};
}

export default async function AppPage({ params }: PageProps<"/[lang]/app">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <>
      <SiteHeader lang={lang} path="/app" />
      <main className="band">
        <div className="wrap account">
          <ClientHome lang={lang} t={CLIENT[lang]} />
        </div>
      </main>
    </>
  );
}
