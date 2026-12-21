"use client";
// A password box with a button that shows the letters while typing, so people can check what they typed
// instead of guessing at dots. Used on the login page and in the last step of joining.
import { useState, type InputHTMLAttributes } from "react";
import { CLIENT } from "@/lib/client-i18n";
import type { Lang } from "@/lib/i18n";
import { Icon } from "./Icon";

export function PasswordInput({ lang, ...input }: { lang: Lang } & Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [show, setShow] = useState(false);
  const t = CLIENT[lang];
  return (
    <div className="password-box">
      <input {...input} type={show ? "text" : "password"} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
      <button type="button" className="password-eye" onClick={() => setShow((v) => !v)} aria-label={show ? t.hidePassword : t.showPassword}>
        <Icon name={show ? "eyeOff" : "eye"} />
      </button>
    </div>
  );
}
