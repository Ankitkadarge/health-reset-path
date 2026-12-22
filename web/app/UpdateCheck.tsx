"use client";
// After an update, a page that was already open keeps the old version until it reloads: fixes don't reach it and its
// buttons can stop working. Each time the app comes back on screen, this asks which version is live and reloads an old
// page before the person starts using it, unless that would lose something (`unsent` in lib/app-update.ts).
// A send that fails for this reason can reload too; the new page then says so here, for a few seconds.
import { useEffect, useState } from "react";
import { appVersion, dropDrafts, reloadForUpdate, takeUpdateNote, unsent, watchEdits } from "@/lib/app-update";

const EVERY = 60_000; // ask at most once a minute
const WAIT = 1500; // after coming back on screen: let a photo or file the person just picked arrive first
const SHOW = 15_000; // how long "The app was just updated" stays

export function UpdateCheck({ note }: { note: string }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    dropDrafts("old"); // anything kept for a reload that is too old to be put back now
    if (!takeUpdateNote()) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the note is about this page load, known only in the browser
    setShow(true);
    const t = setTimeout(() => setShow(false), SHOW);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const stopWatching = watchEdits();
    let asked = Date.now(); // the page has just opened, so it is the live version
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function check() {
      const mine = appVersion();
      if (!mine || document.visibilityState !== "visible" || Date.now() - asked < EVERY) return;
      asked = Date.now();
      try {
        const res = await fetch("/api/version", { cache: "no-store" });
        const { version } = (await res.json()) as { version?: unknown };
        if (typeof version !== "string" || !version || version === mine) return;
        // Looked at again once the answer is in: the person may have left meanwhile (to take a photo) or started something.
        if (document.visibilityState === "visible" && !unsent()) reloadForUpdate(false);
      } catch { /* offline, or a hiccup: ask again next time */ }
    }
    const soon = () => { clearTimeout(timer); timer = setTimeout(check, WAIT); };
    const restored = (e: PageTransitionEvent) => { if (e.persisted) soon(); }; // back from the browser's back-forward memory
    document.addEventListener("visibilitychange", soon);
    window.addEventListener("focus", soon);
    window.addEventListener("pageshow", restored);
    return () => {
      clearTimeout(timer);
      stopWatching();
      document.removeEventListener("visibilitychange", soon);
      window.removeEventListener("focus", soon);
      window.removeEventListener("pageshow", restored);
    };
  }, []);

  // Always on the page, so screen readers announce the note when it appears.
  return <div className="update-note" role="status">{show && <p>{note}</p>}</div>;
}
