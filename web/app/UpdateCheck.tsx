"use client";
// After an update, a page that was already open keeps the old version until it reloads: fixes don't reach it and its
// buttons can stop working. Each time the app comes back on screen, this asks which version is live and reloads an old
// page before the person starts using it, unless that would lose something (`unsent` in lib/app-update.ts) or they
// are typing (the keyboard would close).
// The browser says "back on screen" with events, but a phone's home-screen app often gets none of them: on an iPhone
// (test of 22 Dec) the app came back with no event at all, so it never asked. So a small clock notices it too. A
// phone freezes an app it leaves; when the app comes back, the clock runs again, late by as long as it was away.
// A send that fails for this reason can reload too; the new page then says so here, for a few seconds. So does a page
// that restarted because a send got no answer in time (`restartIfStuck`), and the server log notes that restart.
import { useEffect, useState } from "react";
import { appVersion, dropDrafts, reloadForUpdate, takeRestartNote, takeUpdateNote, typingNow, unsent, watchEdits } from "@/lib/app-update";

const EVERY = 60_000; // ask at most once a minute
const WAIT = 1500; // after coming back on screen: let a photo or file the person just picked arrive first
const SHOW = 15_000; // how long "The app was just updated" stays
const TICK = 5_000; // the clock
const AWAY = 20_000; // the clock this late: the page was frozen, so the app has just come back

// What made the page ask: the server notes it in its log with the answer (app/api/version/route.ts).
type Why = "shown" | "focus" | "restored" | "woke";
const homeScreen = () =>
  (navigator as Navigator & { standalone?: boolean }).standalone === true || matchMedia("(display-mode: standalone)").matches;

export function UpdateCheck({ note, restartNote = note }: { note: string; restartNote?: string }) {
  const [show, setShow] = useState<"" | "update" | "restart">("");

  useEffect(() => {
    dropDrafts("old"); // anything kept for a reload that is too old to be put back now
    const restarted = takeRestartNote();
    // Noted in the server log, so a phone that got stuck can be seen there (which wait ran out, and the kind of device).
    if (restarted) {
      const app = homeScreen() ? "&app=1" : "";
      void fetch(`/api/version?from=${appVersion() || "none"}&why=stuck-${restarted}${app}`, { cache: "no-store" }).catch(() => undefined);
    }
    const which = takeUpdateNote() ? "update" : restarted ? "restart" : "";
    if (!which) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the note is about this page load, known only in the browser
    setShow(which);
    const t = setTimeout(() => setShow(""), SHOW);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const stopWatching = watchEdits();
    let asked = Date.now(); // the page has just opened, so it is the live version
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function check(why: Why) {
      const mine = appVersion();
      if (!mine || document.visibilityState !== "visible" || Date.now() - asked < EVERY) return;
      asked = Date.now();
      try {
        const res = await fetch(`/api/version?from=${mine}&why=${why}${homeScreen() ? "&app=1" : ""}`, { cache: "no-store" });
        const { version } = (await res.json()) as { version?: unknown };
        if (typeof version !== "string" || !version || version === mine) return;
        // Looked at again once the answer is in: the person may have left meanwhile (to take a photo), started
        // something, or be typing. Then it waits for the next time the app comes back.
        if (document.visibilityState === "visible" && !unsent() && !typingNow()) reloadForUpdate(false);
      } catch { /* offline, or a hiccup: ask again next time */ }
    }
    const soon = (why: Why) => { clearTimeout(timer); timer = setTimeout(() => void check(why), WAIT); };
    const shown = () => soon("shown");
    const focused = () => soon("focus");
    const restored = (e: PageTransitionEvent) => { if (e.persisted) soon("restored"); }; // back from the browser's back-forward memory
    let ticked = Date.now();
    const clock = setInterval(() => {
      const now = Date.now();
      if (now - ticked > AWAY) soon("woke");
      ticked = now;
    }, TICK);
    document.addEventListener("visibilitychange", shown);
    window.addEventListener("focus", focused);
    window.addEventListener("pageshow", restored);
    return () => {
      clearTimeout(timer);
      clearInterval(clock);
      stopWatching();
      document.removeEventListener("visibilitychange", shown);
      window.removeEventListener("focus", focused);
      window.removeEventListener("pageshow", restored);
    };
  }, []);

  // Always on the page, so screen readers announce the note when it appears.
  return <div className="update-note" role="status">{show && <p>{show === "restart" ? restartNote : note}</p>}</div>;
}
