"use client";
import { useRef, useState, useTransition } from "react";
import { createClient } from "@supabase/supabase-js";
import { confirmReport, startSignup } from "@/app/actions";
import { CONDITIONS, LANGS, LANG_NAMES, type Condition, type Dict, type Lang } from "@/lib/i18n";
import { MAX_REPORT_BYTES, REPORT_TYPES, normalisePhone, type FieldKey } from "@/lib/signup-schema";

type Props = { lang: Lang; t: Dict["form"]; conditions: Dict["conditions"] };
type Phase = "idle" | "sending" | "uploading";
type Done = { name: string; uploadFailed: boolean };

// Some phones give HEIC photos no type; work it out from the file name.
function reportType(file: File): string | null {
  if (file.type in REPORT_TYPES) return file.type;
  if (/\.(heic|heif)$/i.test(file.name)) return "image/heic";
  if (/\.jpe?g$/i.test(file.name)) return "image/jpeg";
  if (/\.pdf$/i.test(file.name)) return "application/pdf";
  return null;
}

export function SignupForm({ lang, t, conditions }: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);
  const [errors, setErrors] = useState<FieldKey[]>([]);
  const [serverError, setServerError] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [showOther, setShowOther] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const [, startTransition] = useTransition();
  const busy = phase !== "idle";

  const has = (k: FieldKey) => errors.includes(k);
  const errId = (k: FieldKey) => `err-${k}`;
  const fieldProps = (k: FieldKey) => ({
    "aria-invalid": has(k) || undefined,
    "aria-describedby": has(k) ? errId(k) : undefined,
  });
  const err = (k: FieldKey) =>
    has(k) ? <p className="field-error" id={errId(k)}>{t.errors[k]}</p> : null;

  function focusFirstError(found: FieldKey[]) {
    const order: FieldKey[] = ["name", "phone", "age", "conditions", "other", "file", "consent"];
    const first = order.find((k) => found.includes(k));
    if (!first) return;
    const el = formRef.current?.querySelector<HTMLElement>(`[data-field="${first}"]`);
    el?.focus();
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const file = fd.get("report");
    const hasFile = file instanceof File && file.size > 0;
    const type = hasFile ? reportType(file) : null;

    const input = {
      name: String(fd.get("name") ?? ""),
      phone: String(fd.get("phone") ?? ""),
      language: String(fd.get("language") ?? lang),
      age: String(fd.get("age") ?? ""),
      conditions: fd.getAll("conditions").map(String) as Condition[],
      other: String(fd.get("other") ?? ""),
      consent: fd.get("consent") === "on",
      reportType: type,
      reportSize: hasFile ? file.size : null,
    };

    // Quick checks in the browser, so people see problems at once.
    // The server checks everything again.
    const found: FieldKey[] = [];
    if (!input.name.trim()) found.push("name");
    if (!normalisePhone(input.phone)) found.push("phone");
    const age = Number(input.age);
    if (!Number.isInteger(age) || age < 18 || age > 100) found.push("age");
    if (input.conditions.length === 0) found.push("conditions");
    if (input.conditions.includes("other") && !input.other.trim()) found.push("other");
    if (hasFile && (!type || file.size > MAX_REPORT_BYTES)) found.push("file");
    if (!input.consent) found.push("consent");

    setServerError(false);
    setErrors(found);
    if (found.length) {
      focusFirstError(found);
      return;
    }

    setPhase("sending");
    startTransition(async () => {
      const res = await startSignup(input, String(fd.get("website") ?? ""));
      if (!res.ok) {
        setPhase("idle");
        if ("fields" in res) {
          setErrors(res.fields);
          focusFirstError(res.fields);
        } else setServerError(true);
        return;
      }

      let uploadFailed = false;
      if (hasFile && res.signupId) {
        if (!res.uploadPath) uploadFailed = true;
        else {
          setPhase("uploading");
          try {
            const sb = createClient(
              process.env.NEXT_PUBLIC_SUPABASE_URL!,
              process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
              { auth: { persistSession: false, autoRefreshToken: false } },
            );
            const { error } = await sb.storage
              .from("reports")
              .upload(res.uploadPath, file, { contentType: type!, upsert: false });
            if (error) throw error;
            const c = await confirmReport(res.signupId, res.uploadPath);
            uploadFailed = !c.ok;
          } catch {
            uploadFailed = true;
          }
        }
      }

      setPhase("idle");
      setDone({ name: input.name.trim().split(/\s+/)[0], uploadFailed });
      requestAnimationFrame(() => doneRef.current?.focus());
    });
  }

  if (done) {
    return (
      <div className="form-done" ref={doneRef} tabIndex={-1} role="status">
        <p className="form-done-main">{t.success.replace("{name}", done.name)}</p>
        {done.uploadFailed && <p>{t.uploadFailed}</p>}
      </div>
    );
  }

  return (
    <form ref={formRef} className="form" onSubmit={onSubmit} noValidate>
      {(errors.length > 0 || serverError) && (
        <p className="form-alert" role="alert">
          {serverError ? t.errors.server : t.errors.summary}
        </p>
      )}

      <div className="field">
        <label htmlFor="f-name">{t.name}</label>
        <input id="f-name" name="name" autoComplete="name" maxLength={100} data-field="name" {...fieldProps("name")} />
        {err("name")}
      </div>

      <div className="field">
        <label htmlFor="f-phone">{t.phone}</label>
        <p className="hint" id="hint-phone">{t.phoneHint}</p>
        <div className="phone">
          <span aria-hidden="true">+91</span>
          <input
            id="f-phone"
            name="phone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            maxLength={16}
            data-field="phone"
            aria-invalid={has("phone") || undefined}
            aria-describedby={has("phone") ? `hint-phone ${errId("phone")}` : "hint-phone"}
          />
        </div>
        {err("phone")}
      </div>

      <fieldset className="field">
        <legend>{t.language}</legend>
        <div className="choices choices-row">
          {LANGS.map((l) => (
            <label key={l} className="choice" lang={l}>
              <input type="radio" name="language" value={l} defaultChecked={l === lang} />
              <span>{LANG_NAMES[l]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="field field-short">
        <label htmlFor="f-age">{t.age}</label>
        <input id="f-age" name="age" type="number" inputMode="numeric" min={18} max={100} data-field="age" {...fieldProps("age")} />
        {err("age")}
      </div>

      <fieldset className="field" {...fieldProps("conditions")}>
        <legend>{t.conditions}</legend>
        <div className="choices">
          {CONDITIONS.map((c, i) => (
            <label key={c} className="choice">
              <input
                type="checkbox"
                name="conditions"
                value={c}
                data-field={i === 0 ? "conditions" : undefined}
                onChange={c === "other" ? (e) => setShowOther(e.currentTarget.checked) : undefined}
              />
              <span>{conditions[c]}</span>
            </label>
          ))}
        </div>
        {err("conditions")}
        {showOther && (
          <div className="field field-nested">
            <label htmlFor="f-other">{t.other}</label>
            <input id="f-other" name="other" maxLength={200} data-field="other" {...fieldProps("other")} />
            {err("other")}
          </div>
        )}
      </fieldset>

      <div className="field">
        <label htmlFor="f-report">{t.report}</label>
        <p className="hint" id="hint-report">{t.reportHint}</p>
        <input
          id="f-report"
          name="report"
          type="file"
          accept="application/pdf,image/jpeg,image/png,image/webp,image/heic,.heic,.heif"
          data-field="file"
          aria-invalid={has("file") || undefined}
          aria-describedby={has("file") ? `hint-report ${errId("file")}` : "hint-report"}
        />
        {err("file")}
      </div>

      <div className="field">
        <label className="consent">
          <input type="checkbox" name="consent" data-field="consent" {...fieldProps("consent")} />
          <span>{t.consent}</span>
        </label>
        {err("consent")}
      </div>

      {/* Hidden from people; bots tend to fill it in. */}
      <div className="hp" aria-hidden="true">
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <button className="button button-primary button-wide" type="submit" disabled={busy}>
        {phase === "sending" ? t.sending : phase === "uploading" ? t.uploading : t.submit}
      </button>
    </form>
  );
}
