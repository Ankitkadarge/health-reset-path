// When the app is updated, a page that was already open keeps running the old version until it reloads. Fixes don't
// reach it, and its buttons can stop working: Next.js then says the server action was "not found" (it did not run).
//
// These helpers reload such a page, keep what the person typed, and let the new page say "The app was just updated.
// Please try again." Two ways in:
// - app/UpdateCheck.tsx asks for the live version when the app comes back on screen. It reloads only when nothing on
//   the page would be lost (`unsent`) and the person isn't typing (`typingNow`).
// - A send that fails because the page is old. The client app reloads at once: what matters there is put back. The
//   care team's pages reload only when nothing would be lost (`reloadIfSafe`); otherwise they ask for a reload by hand.
// The client app also restarts a page whose send never got an answer in time (`restartIfStuck`), in the same way.
// Browser only.
import { unstable_isUnrecognizedActionError } from "next/navigation";
import { isTimedOut, type Wait } from "./time-limit";

/** This build's version, built in from next.config.ts. Empty in a build on a laptop: then there is nothing to compare. */
export const appVersion = (): string => process.env.APP_VERSION ?? "";

const LAST = "hrp-update"; // the last reload for an update: { at, note, from: the version it reloaded from }
const DRAFT = "hrp-draft:"; // + a name: what someone typed, kept across that reload
const QUIET = 60_000; // at most one reload for an update a minute, so it can never loop
const AGAIN = 10 * 60_000; // after a reload that came back with the same version, none for 10 minutes
const SAY = 2 * 60_000; // the reloaded page says "updated" only if it opened within 2 minutes
const KEEP = 10 * 60_000; // a kept draft is put back within 10 minutes, or never

function read<T>(key: string): T | null {
  try { return JSON.parse(sessionStorage.getItem(key) ?? "null") as T | null; } catch { return null; }
}
function write(key: string, value: unknown): boolean {
  try { sessionStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}

// ---------- What a reload would lose ----------
// - [data-unsent="name"]: work in progress, such as a send, an AI draft running, or a photo picked and not sent.
// - Any box, drop-down, tick box or choice the person changed since the page opened (a box they emptied counts too),
//   until its form has saved it (`startSave`). Not inside [data-kept]: that is put back after a reload, saved
//   already, or doesn't matter (a filter).
// - A file picked in a file box.
const before = new WeakMap<Element, string>(); // a box's value before the person's first change
const picked = new WeakSet<Element>(); // drop-downs, tick boxes and choices the person changed
let typedAt = 0; // when the person last tapped into a box or typed in one
const TYPING = 10_000; // that recent, with the box still in use: they are typing
const PICKS = new Set(["checkbox", "radio", "range", "color"]);
const NOT_TEXT = new Set([...PICKS, "file", "hidden", "button", "submit", "reset", "image"]);
const isText = (el: unknown): el is HTMLInputElement | HTMLTextAreaElement =>
  el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && !NOT_TEXT.has(el.type));
const isPick = (el: unknown): el is HTMLSelectElement | HTMLInputElement =>
  el instanceof HTMLSelectElement || (el instanceof HTMLInputElement && PICKS.has(el.type));
const valueOf = (el: Element): string =>
  el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio") ? String(el.checked)
  : el instanceof HTMLSelectElement ? Array.from(el.selectedOptions, (o) => o.value).join("\n")
  : (el as HTMLInputElement).value ?? "";

/** Start noting what the person changes on the page (app/UpdateCheck.tsx). Returns the function that stops it. */
export function watchEdits(): () => void {
  // A box's value before the first change: noted when it gets the focus, or at the latest just before it changes.
  const first = (e: Event) => { if (isText(e.target) && !before.has(e.target)) before.set(e.target, e.target.value); };
  const changed = (e: Event) => {
    if (isText(e.target)) { if (!before.has(e.target)) before.set(e.target, ""); } // filled in some other way, e.g. autofill
    else if (isPick(e.target)) picked.add(e.target);
  };
  // A tap into a box, or typing in one. Not the focus itself: a box keeps it while the app is away, and gets it back
  // when the app returns, so an old focus says nothing about typing now.
  const typing = (e: Event) => { if (isText(e.target)) typedAt = Date.now(); };
  const on = [["focusin", first], ["beforeinput", first], ["input", changed], ["change", changed],
    ["pointerdown", typing], ["beforeinput", typing], ["input", typing]] as const;
  for (const [type, fn] of on) document.addEventListener(type, fn, true);
  return () => { for (const [type, fn] of on) document.removeEventListener(type, fn, true); };
}

/** Whether a reload now would lose something (see above). `mine`: the [data-unsent] name of the caller's own send. */
export function unsent(mine?: string): boolean {
  for (const el of document.querySelectorAll<HTMLElement>("[data-unsent]")) if (el.dataset.unsent !== mine) return true;
  for (const el of document.querySelectorAll("input, textarea, select")) {
    if (el instanceof HTMLInputElement && el.type === "file") { if (el.files?.length) return true; continue; }
    if (el.closest("[data-kept]")) continue;
    if (picked.has(el) || (isText(el) && before.has(el) && el.value !== before.get(el))) return true;
  }
  return false;
}

/** Whether the person is typing in a box right now: they tapped into it or typed in the last few seconds, and it still
 *  has the focus. A reload would close the keyboard under their fingers. */
export const typingNow = (): boolean => isText(document.activeElement) && Date.now() - typedAt < TYPING;

/** For a form that saves what it holds (the care team's intake): call this as the save starts, and what it returns once
 *  the save worked. What the form held then no longer counts as unsent; a change made while it saved still does. */
export function startSave(form: Element): () => void {
  const held = Array.from(form.querySelectorAll("input, textarea, select"), (el) => [el, valueOf(el)] as const);
  return () => {
    for (const [el, was] of held) {
      if (valueOf(el) !== was) continue; // changed again while saving
      picked.delete(el);
      if (isText(el)) before.set(el, was);
    }
  };
}

// ---------- Reloading ----------
// Parts of the page that hold something not sent yet (the message box, a photo, a form) save it just before a reload.
const savers = new Set<() => void>();

/** Run `save` just before a reload for an update. Returns the function that stops it: use it as an effect's cleanup. */
export function keepOnUpdate(save: () => void): () => void {
  savers.add(save);
  return () => { savers.delete(save); };
}

/** Reload to get the new version, after the savers have run. Not if the page was already reloaded for an update in the
 *  last minute, nor for 10 minutes after a reload that came back with this same version (another would not help yet):
 *  then the page stays as it is. `note`: the new page says the app was updated (a send had failed). True if reloading. */
export function reloadForUpdate(note: boolean): boolean {
  const last = read<{ at: number; from?: string }>(LAST);
  const mine = appVersion();
  const ago = last ? Date.now() - last.at : Infinity;
  if (ago < QUIET || (mine && last?.from === mine && ago < AGAIN)) return false;
  if (!write(LAST, { at: Date.now(), note, from: mine })) return false; // it could not remember this reload, so it can't rule out a loop
  for (const save of savers) {
    try { save(); } catch { /* the reload matters more */ }
  }
  location.reload();
  return true;
}

/** For a server action that threw: true (and reloading) if it failed only because this page is an older version.
 *  `note`: false for something the page did by itself, or that worked anyway, where "Please try again" makes no sense. */
export function reloadIfOutOfDate(err: unknown, note = true): boolean {
  return unstable_isUnrecognizedActionError(err) && reloadForUpdate(note);
}

/** The care team's pages, for a server action that threw. Like reloadIfOutOfDate, but never over something not saved:
 *  "reloading"; "by-hand" when the page is an older version but can't reload now (something isn't saved, or it was
 *  just reloaded), so the person saves their changes and reloads it; false for any other error.
 *  `mine`: the [data-unsent] name of this send, which doesn't count. */
export function reloadIfSafe(err: unknown, mine: string): "reloading" | "by-hand" | false {
  if (!unstable_isUnrecognizedActionError(err)) return false;
  return !unsent(mine) && reloadForUpdate(true) ? "reloading" : "by-hand";
}

/** On the reloaded page: whether to say "The app was just updated". True once. */
export function takeUpdateNote(): boolean {
  const last = read<{ at: number; note: boolean }>(LAST);
  if (!last?.note || Date.now() - last.at > SAY) return false;
  write(LAST, { ...last, note: false });
  return true;
}

// ---------- Restarting after a wait that never finished ----------
// A send in the client app waits for the sign-in token, then for the server, each with a time limit
// (lib/time-limit.ts). When one runs out, something on the phone is stuck, such as a request that was going when an
// iPhone put the app in the background. Trying again on the same page would wait for the same thing, so the page
// restarts: a fresh page gets a fresh sign-in and connection. What the person typed is kept, as for an update.
const RESTART = "hrp-restart"; // the last restart: { at, note, wait }
const RESTART_QUIET = 2 * 60_000; // at most one restart every 2 minutes, so it can never loop

/** For a send that threw: true (and restarting) if a wait ran out of time. False for any other error; and when the
 *  phone has no internet, or the page restarted for this in the last 2 minutes: then the caller says it couldn't
 *  connect. */
export function restartIfStuck(err: unknown): boolean {
  if (!isTimedOut(err)) return false;
  // With no internet, a restarted page could not even open: an iPhone home-screen app would be left on an error
  // screen with no way to reload. The caller says it couldn't connect instead.
  if (navigator.onLine === false) return false;
  const last = read<{ at?: unknown }>(RESTART);
  if (typeof last?.at === "number" && Date.now() - last.at < RESTART_QUIET) return false;
  if (!write(RESTART, { at: Date.now(), note: true, wait: err.wait })) return false; // it could not remember this restart, so it can't rule out a loop
  for (const save of savers) {
    try { save(); } catch { /* the restart matters more */ }
  }
  location.reload();
  return true;
}

/** On the restarted page: which wait ran out of time, once, for the note and the server log. */
export function takeRestartNote(): Wait | null {
  const last = read<{ at?: unknown; note?: unknown; wait?: unknown }>(RESTART);
  if (!last?.note || typeof last.at !== "number" || Date.now() - last.at > SAY) return null;
  write(RESTART, { ...last, note: false });
  return last.wait === "request" ? "request" : "signin";
}

// ---------- Drafts kept across a reload ----------
// Only in this browser tab (sessionStorage), for 10 minutes at most, and only for the person they belong to.

/** Keep a draft across the reload. `owner`: whose it is, when it holds someone's own words or photo. False if the
 *  browser would not store it (for example, a photo that is too big). */
export function keepDraft(name: string, value: unknown, owner = ""): boolean {
  return write(DRAFT + name, { at: Date.now(), owner, value });
}

/** The draft kept for `owner` before a recent reload, or null. One that is too old or someone else's is deleted.
 *  Safe in a useState starting value: calling it twice gives the same answer. */
export function peekDraft<T>(name: string, owner = ""): T | null {
  const kept = read<{ at?: unknown; owner?: unknown; value?: T }>(DRAFT + name);
  // No owner at all: kept by the version before drafts had one, just before the reload into this version.
  const theirs = kept?.owner === undefined || kept.owner === owner;
  if (kept && typeof kept.at === "number" && Date.now() - kept.at < KEEP && theirs) return kept.value ?? null;
  dropDraft(name); // none, damaged, too old, or someone else's
  return null;
}

/** Forget a draft once it is back on the page. */
export function dropDraft(name: string) {
  try { sessionStorage.removeItem(DRAFT + name); } catch { /* nothing kept */ }
}

/** Delete kept drafts: "all" at log-out, so the next person to use this phone never sees them; "old", each time a
 *  page opens, the ones too old to be put back. */
export function dropDrafts(which: "all" | "old") {
  try {
    const keys = Array.from({ length: sessionStorage.length }, (_, i) => sessionStorage.key(i));
    for (const key of keys) {
      if (!key?.startsWith(DRAFT)) continue;
      const at = read<{ at?: unknown }>(key)?.at;
      if (which === "all" || typeof at !== "number" || Date.now() - at >= KEEP) sessionStorage.removeItem(key);
    }
  } catch { /* storage blocked: nothing kept */ }
}
