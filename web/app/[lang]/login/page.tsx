import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLang } from "@/lib/i18n";
import { CLIENT } from "@/lib/client-i18n";
import { SiteHeader } from "../SiteHeader";
import { AuthForm } from "./AuthForm";

export async function generateMetadata({ params }: PageProps<"/[lang]/login">): Promise<Metadata> {
  const { lang } = await params;
  return isLang(lang) ? { title: `${CLIENT[lang].loginTitle} · Health Reset Path`, robots: { index: false } } : {};
}

export default async function LoginPage({ params }: PageProps<"/[lang]/login">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <>
      <SiteHeader lang={lang} path="/login" />
      <main className="band band-app">
        <div className="wrap account">
          <AuthForm lang={lang} t={CLIENT[lang]} />
        </div>
      </main>
    </>
  );
}
