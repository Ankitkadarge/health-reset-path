// Health Reset Path service worker: shows Saathi's reminders on the phone (web push), nothing else.
// It never caches pages or handles other requests, so the app always loads fresh from the internet.
// The server sends { title, body, url, tag, lang } (lib/saathi/reminders.ts). No health details are ever in it.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

const appPath = (url) => (typeof url === "string" && /^\/(en|hi|kn)\/app$/.test(url) ? url : "/en/app");

self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = {}; }
  const text = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");
  event.waitUntil(self.registration.showNotification(text(data.title, 60) || "Saathi", {
    body: text(data.body, 240),
    lang: text(data.lang, 5),
    tag: text(data.tag, 40) || "saathi-reminder", // a new reminder replaces an unread one: never a pile
    renotify: true,
    icon: "/icons/app-192.png",
    badge: "/icons/badge-96.png",
    data: { url: appPath(data.url) },
  }));
});

// Tapping the reminder opens the app (or brings it to the front if it is already open).
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const path = appPath(event.notification.data && event.notification.data.url);
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const here = open.find((c) => new URL(c.url).pathname === path);
    if (here) return here.focus();
    return self.clients.openWindow(path);
  })());
});
