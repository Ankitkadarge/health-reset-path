import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLang } from "@/lib/i18n";
import { CLIENT } from "@/lib/client-i18n";
import { APP } from "@/lib/app-i18n";
import { SiteHeader } from "../SiteHeader";
import { ClientHome } from "./ClientHome";
import "./app.css";

// Saathi's first message of the day and progress reviews run on this route: give the AI time.
export const maxDuration = 300;

export async function generateMetadata({ params }: PageProps<"/[lang]/app">): Promise<Metadata> {
  const { lang } = await params;
  return isLang(lang) ? { title: `${CLIENT[lang].app.planTitle} · Health Reset Path`, robots: { index: false } } : {};
}

export default async function AppPage({ params }: PageProps<"/[lang]/app">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <>
      <SiteHeader lang={lang} path="/app" />
      <main className="band band-app">
        <div className="wrap account">
          <ClientHome lang={lang} t={CLIENT[lang]} app={APP[lang]} />
        </div>
      </main>
    </>
  );
}
