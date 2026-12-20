"use client";
// "Add to home screen" card on /app, so a client never has to find the link again.
// Android browsers can offer their own install box ("beforeinstallprompt"): there the card is one button.
// iPhone and iPad never offer it, so there the card shows where the phone keeps "Add to Home Screen".
// Phones and tablets only. Hidden when opened from the home screen, once added, and for 14 days after "Not now".
// The reminders card (Reminders.tsx) waits while this card shows, so there is only ever one card at the top.
import { Fragment, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import type { AppDict } from "@/lib/app-i18n";
import { Icon, type IconName } from "../Icon";

type InstallOffer = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
type Place = "home-screen" | "resting" | "added" | "ios" | "menu" | "computer";

const NOT_NOW = "hrp-install-not-now"; // when "Not now" was pressed
const ADDED = "hrp-install-added"; // when this browser added the app
const REST_DAYS = 14;

// The browser may make its offer before this card appears, so listen as soon as this file loads.
let offer: InstallOffer | null = null;
let addedNow = false;
let closedNow = false; // closed on this visit ("Not now", or "OK" after adding)
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const neverChanges = () => () => {};

const readTime = (key: string) => { try { return Number(localStorage.getItem(key)) || 0; } catch { return 0; } };
const saveTime = (key: string) => { try { localStorage.setItem(key, String(Date.now())); } catch { /* storage blocked: the card shows again next time */ } };
const markAdded = () => { offer = null; addedNow = true; saveTime(ADDED); changed(); };
const close = () => { closedNow = true; changed(); };

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); offer = e as InstallOffer; changed(); });
  window.addEventListener("appinstalled", markAdded);
}

// Opens the browser's own install box. An offer works only once, whatever the answer.
async function askBrowser() {
  const o = offer;
  if (!o) return;
  try {
    await o.prompt();
    if ((await o.userChoice).outcome === "accepted") return markAdded();
  } catch { /* the offer was already used */ }
  offer = null;
  changed();
}

function place(): Place {
  if ((navigator as Navigator & { standalone?: boolean }).standalone || matchMedia("(display-mode: standalone)").matches) return "home-screen";
  if (Date.now() - readTime(NOT_NOW) < REST_DAYS * 86_400_000) return "resting";
  if (readTime(ADDED)) return "added";
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ios"; // iPads say "Macintosh"
  return matchMedia("(pointer: coarse)").matches ? "menu" : "computer";
}

// Whether the card is on screen (the same rules as InstallCard below), for the reminders card.
function showing(): boolean {
  if (closedNow) return false;
  const where = place();
  if (where === "home-screen" || where === "resting" || where === "computer") return false;
  return addedNow || offer !== null || where !== "added";
}
export const useInstallCardShowing = () => useSyncExternalStore(subscribe, showing, () => false);

// "{share}" and the like become small drawings of the phone's own buttons. The words beside them say the same.
const BUTTONS: Record<string, IconName> = { share: "share", page: "pageMenu", more: "moreDots", add: "addSquare", menu: "menuDots" };
function Step({ text }: { text: string }) {
  return (
    <>
      {text.split(/\{(share|page|more|add|menu)\}/).map((part, i) =>
        i % 2 ? <Icon key={i} name={BUTTONS[part]} className="icon-inline" /> : <Fragment key={i}>{part}</Fragment>,
      )}
    </>
  );
}

export function InstallCard({ t }: { t: AppDict["install"] }) {
  const where = useSyncExternalStore(neverChanges, place, () => "computer" as Place);
  const browserOffer = useSyncExternalStore(subscribe, () => offer, () => null);
  const added = useSyncExternalStore(subscribe, () => addedNow, () => false);
  const closed = useSyncExternalStore(subscribe, () => closedNow, () => false);
  const [asking, setAsking] = useState(false);

  if (closed || where === "home-screen" || where === "resting" || where === "computer") return null;
  const icon = <Image className="install-icon" src="/icons/app-192.png" alt="" width={56} height={56} />;

  if (added) {
    return (
      <section className="card install-card">
        {icon}
        <div>
          <p className="install-done" role="status">{t.done}</p>
          <div className="install-actions"><button className="link-button" onClick={close}>{t.ok}</button></div>
        </div>
      </section>
    );
  }

  const mode = browserOffer ? "button" : where === "added" ? null : where;
  if (!mode) return null;
  const add = () => { setAsking(true); askBrowser().finally(() => setAsking(false)); };
  const notNow = () => { saveTime(NOT_NOW); close(); };

  return (
    <section className="card install-card" aria-labelledby="install-title">
      {icon}
      <div>
        <h2 id="install-title">{t.title}</h2>
        <p>{t.text}</p>
        {mode !== "button" && <ol className="install-steps">{t[mode].map((s) => <li key={s}><Step text={s} /></li>)}</ol>}
        <div className="install-actions">
          {mode === "button" && <button className="button button-primary" onClick={add} disabled={asking}>{t.button}</button>}
          <button className="link-button" onClick={notNow}>{t.notNow}</button>
        </div>
      </div>
    </section>
  );
}
