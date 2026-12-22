// What the join form (/[lang]/start) starts with when it opens: the answers kept in this browser, plus two rules.
// 1. A programme picked on the landing page (?months=3|6|12) is the person's latest choice, so it wins over a kept one.
// 2. "Language for Saathi" follows the page's language, unless the person picked a language themselves.
// Tested in tests/start-draft.test.ts.
import { MONTHS, emptyAnswers } from "./enrol-schema";
import type { Lang } from "./i18n";

export type StartAnswers = ReturnType<typeof emptyAnswers>;

/** What the form keeps in localStorage. `langChosen` is true once the person taps a language themselves;
 *  `consentDemo` once they tick the consent while the demo wording is shown. */
export type KeptStart = { a?: Partial<StartAnswers>; step?: string; langChosen?: boolean; consentDemo?: boolean };

export function startingAnswers(pageLang: Lang, kept: KeptStart | null, urlMonths: string | null): { a: StartAnswers; langChosen: boolean } {
  const a: StartAnswers = { ...emptyAnswers(pageLang, "6"), ...(kept?.a ?? {}) } as StartAnswers;
  if (urlMonths && (MONTHS as readonly string[]).includes(urlMonths)) a.programme_months = urlMonths;
  const langChosen = kept?.langChosen === true;
  if (!langChosen) a.language = pageLang;
  return { a, langChosen };
}
