"use client";
// After an update, a page that was already open keeps the old version until it reloads: fixes don't reach it and its
// buttons can stop working. Each time the app comes back on screen, this asks which version is live and reloads an old
// page before the person starts using it, unless that would lose something typed or picked and not sent yet.
// A send that fails for this reason reloads too (lib/app-update.ts); the new page then says so here, for a few seconds.
import { useEffect, useState } from "react";
import { appVersion, reloadForUpdate, takeUpdateNote } from "@/lib/app-update";

const EVERY = 60_000; // ask at most once a minute
const WAIT = 1500; // after coming back on screen: let a photo or file the person just picked arrive first
const SHOW = 10_000; // how long "The app was just updated" stays

// Boxes the person has typed into since the page opened. Boxes inside [data-kept] are saved before a reload and put back.
const typed = new WeakSet<EventTarget>();
const NOT_TEXT = new Set(["checkbox", "radio", "hidden", "button", "submit", "reset", "range", "color", "image"]);

/** Something typed or picked, not sent yet, that a reload would lose. */
function unsent(): boolean {
  if (document.querySelector("[data-unsent]")) return true;
  for (const el of document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea")) {
    if (el instanceof HTMLInputElement && el.type === "file") {
      if (el.files?.length) return true;
    } else if (!(el instanceof HTMLInputElement && NOT_TEXT.has(el.type))) {
      if (typed.has(el) && el.value.trim() && !el.closest("[data-kept]")) return true;
    }
  }
  return false;
}

export function UpdateCheck({ note }: { note: string }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!takeUpdateNote()) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the note is about this page load, known only in the browser
    setShow(true);
    const t = setTimeout(() => setShow(false), SHOW);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const onInput = (e: Event) => { if (e.target) typed.add(e.target); };
    document.addEventListener("input", onInput, true);
    let asked = Date.now(); // the page has just opened, so it is the live version
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function check() {
      const mine = appVersion();
      if (!mine || document.visibilityState !== "visible" || Date.now() - asked < EVERY) return;
      asked = Date.now();
      try {
        const res = await fetch("/api/version", { cache: "no-store" });
        const { version } = (await res.json()) as { version?: unknown };
        if (typeof version === "string" && version && version !== mine && !unsent()) reloadForUpdate(false);
      } catch { /* offline, or a hiccup: ask again next time */ }
    }
    const soon = () => { clearTimeout(timer); timer = setTimeout(check, WAIT); };
    const restored = (e: PageTransitionEvent) => { if (e.persisted) soon(); }; // back from the browser's back-forward memory
    document.addEventListener("visibilitychange", soon);
    window.addEventListener("focus", soon);
    window.addEventListener("pageshow", restored);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("input", onInput, true);
      document.removeEventListener("visibilitychange", soon);
      window.removeEventListener("focus", soon);
      window.removeEventListener("pageshow", restored);
    };
  }, []);

  // Always on the page, so screen readers announce the note when it appears.
  return <div className="update-note" role="status">{show && <p>{note}</p>}</div>;
}
