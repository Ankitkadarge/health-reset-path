import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLang } from "@/lib/i18n";
import { START } from "@/lib/start-i18n";
import { SiteHeader } from "../SiteHeader";
import { StartWizard } from "./StartWizard";
import "./start.css";

// After the answers are saved, the AI drafts the plan in the background on this route: give it time.
export const maxDuration = 300;

export async function generateMetadata({ params }: PageProps<"/[lang]/start">): Promise<Metadata> {
  const { lang } = await params;
  return isLang(lang) ? { title: `${START[lang].title} · Health Reset Path`, description: START[lang].intro } : {};
}

export default async function StartPage({ params }: PageProps<"/[lang]/start">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <>
      <SiteHeader lang={lang} path="/start" />
      <main className="band band-tint">
        <div className="wrap start">
          <StartWizard lang={lang} t={START[lang]} />
        </div>
      </main>
    </>
  );
}
