// When the app is updated, a page that was already open keeps running the old version until it reloads. Fixes don't
// reach it, and its buttons can stop working: Next.js then says the server action was "not found" (it did not run).
//
// These helpers reload such a page once, keep what the person typed, and let the new page say "The app was just
// updated. Please try again." The check when the app comes back on screen is in app/UpdateCheck.tsx.
// Browser only.
import { unstable_isUnrecognizedActionError } from "next/navigation";

/** This build's version, built in from next.config.ts. Empty in a build on a laptop: then there is nothing to compare. */
export const appVersion = (): string => process.env.APP_VERSION ?? "";

const LAST = "hrp-update"; // the last reload for an update: { at, note, from: the version it reloaded from }
const DRAFT = "hrp-draft:"; // + a name: what someone typed, kept across that reload
const QUIET = 60_000; // at most one reload for an update a minute, so it can never loop
const SAY = 2 * 60_000; // the reloaded page says "updated" only if it opened within 2 minutes
const KEEP = 10 * 60_000; // a kept draft is put back within 10 minutes, or never

function read<T>(key: string): T | null {
  try { return JSON.parse(sessionStorage.getItem(key) ?? "null") as T | null; } catch { return null; }
}
function write(key: string, value: unknown): boolean {
  try { sessionStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}

// Parts of the page that hold something not sent yet (the message box, a photo, a form) save it just before a reload.
const savers = new Set<() => void>();

/** Run `save` just before a reload for an update. Returns the function that stops it: use it as an effect's cleanup. */
export function keepOnUpdate(save: () => void): () => void {
  savers.add(save);
  return () => { savers.delete(save); };
}

/** Reload to get the new version, after the savers have run. Not if the page was already reloaded for an update in
 *  the last minute, nor if a reload already came back with this same version (it would not help): then the page stays
 *  as it is. `note`: the new page says the app was updated (a send had failed). Returns true if the page is reloading. */
export function reloadForUpdate(note: boolean): boolean {
  const last = read<{ at: number; from?: string }>(LAST);
  const mine = appVersion();
  if (last && (Date.now() - last.at < QUIET || (mine && last.from === mine))) return false;
  if (!write(LAST, { at: Date.now(), note, from: mine })) return false; // it could not remember this reload, so it can't rule out a loop
  for (const save of savers) {
    try { save(); } catch { /* the reload matters more */ }
  }
  location.reload();
  return true;
}

/** For a server action that threw: true (and reloading) if it failed only because this page is an older version.
 *  `note`: false for something the page did by itself, where "Please try again" would make no sense. */
export function reloadIfOutOfDate(err: unknown, note = true): boolean {
  return unstable_isUnrecognizedActionError(err) && reloadForUpdate(note);
}

/** On the reloaded page: whether to say "The app was just updated". True once. */
export function takeUpdateNote(): boolean {
  const last = read<{ at: number; note: boolean }>(LAST);
  if (!last?.note || Date.now() - last.at > SAY) return false;
  write(LAST, { ...last, note: false });
  return true;
}

/** Keep a draft across the reload. False if the browser would not store it (for example, a photo that is too big). */
export function keepDraft(name: string, value: unknown): boolean {
  return write(DRAFT + name, { at: Date.now(), value });
}

/** The draft kept before a recent reload, or null. Leaves it in place, so it is safe in a useState starting value. */
export function peekDraft<T>(name: string): T | null {
  const kept = read<{ at: number; value: T }>(DRAFT + name);
  return kept && Date.now() - kept.at < KEEP ? kept.value : null;
}

/** Forget a draft once it is back on the page. */
export function dropDraft(name: string) {
  try { sessionStorage.removeItem(DRAFT + name); } catch { /* nothing kept */ }
}
