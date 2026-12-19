"use client";
// Client sign-up and login with email and password. After either, the person goes to /app.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseClientArea } from "@/lib/supabase-browser";
import { fill, type ClientDict } from "@/lib/client-i18n";
import type { Lang } from "@/lib/i18n";

export function AuthForm({ lang, t }: { lang: Lang; t: ClientDict }) {
  const router = useRouter();
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [busy, setBusy] = useState(false);

  // Already signed in? Go straight to the client page.
  useEffect(() => {
    supabaseClientArea().auth.getSession().then(({ data }) => {
      if (data.session) router.replace(`/${lang}/app`);
    });
  }, [lang, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const mail = email.trim().toLowerCase();
    if (!mail || !password || (mode === "signup" && !name.trim())) return setError(t.errors.required);
    if (mode === "signup" && password.length < 8) return setError(t.errors.weakPassword);
    setBusy(true);
    const sb = supabaseClientArea();
    if (mode === "signup") {
      const { data, error } = await sb.auth.signUp({
        email: mail,
        password,
        options: { data: { name: name.trim().slice(0, 100), language: lang }, emailRedirectTo: `${location.origin}/${lang}/app` },
      });
      setBusy(false);
      if (error) {
        const m = error.message.toLowerCase();
        return setError(m.includes("already") ? t.errors.exists : m.includes("password") ? t.errors.weakPassword : t.errors.generic);
      }
      // If email confirmation is on, there is no session yet: ask them to open the link.
      if (data.session) router.push(`/${lang}/app`);
      else setSentTo(mail);
    } else {
      const { error } = await sb.auth.signInWithPassword({ email: mail, password });
      setBusy(false);
      if (error) return setError(error.message.toLowerCase().includes("invalid") ? t.errors.badLogin : t.errors.generic);
      router.push(`/${lang}/app`);
    }
  }

  if (sentTo) return <p className="form-done" role="status">{fill(t.checkEmail, { email: sentTo })}</p>;

  return (
    <form className="form" onSubmit={submit} noValidate>
      <h1>{mode === "signup" ? t.signupTitle : t.loginTitle}</h1>
      {mode === "signup" && (
        <div className="field">
          <label htmlFor="a-name">{t.name}</label>
          <input id="a-name" autoComplete="name" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
      )}
      <div className="field">
        <label htmlFor="a-email">{t.email}</label>
        <input id="a-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="a-pass">{t.password}</label>
        {mode === "signup" && <p className="hint" id="a-pass-hint">{t.passwordHint}</p>}
        <input id="a-pass" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"}
          aria-describedby={mode === "signup" ? "a-pass-hint" : undefined} value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      {error && <p className="form-alert" role="alert">{error}</p>}
      <button className="button button-primary button-wide" disabled={busy}>
        {busy ? t.working : mode === "signup" ? t.signupButton : t.loginButton}
      </button>
      <p>
        <button type="button" className="link-button" onClick={() => { setMode(mode === "signup" ? "login" : "signup"); setError(""); }}>
          {mode === "signup" ? t.toLogin : t.toSignup}
        </button>
      </p>
    </form>
  );
}
