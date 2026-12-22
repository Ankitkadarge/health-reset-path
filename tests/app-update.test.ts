// Reloading a page that is an older version of the app (web/lib/app-update.ts): it reloads once and never in a loop,
// keeps what was typed (for the same person only), and reacts only to Next.js's "this action was not found" error.
// The browser is stood in for: sessionStorage, location, the clock, and a page with only [data-unsent] markers on it.
// What counts as unsent among boxes, drop-downs and tick boxes needs a real browser: that is checked there.
// Run: npm test
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";

class Store {
  items = new Map<string, string>();
  full = false; // like a browser that refuses to store anything more
  getItem(k: string) { return this.items.get(k) ?? null; }
  setItem(k: string, v: string) { if (this.full) throw new Error("QuotaExceededError"); this.items.set(k, v); }
  removeItem(k: string) { this.items.delete(k); }
  get length() { return this.items.size; }
  key(i: number) { return [...this.items.keys()][i] ?? null; }
}
const store = new Store();
let reloads = 0;
let now = 1_800_000_000_000;
const realNow = Date.now;
Object.defineProperty(globalThis, "sessionStorage", { value: store, configurable: true, writable: true });
Object.defineProperty(globalThis, "location", { value: { reload: () => { reloads++; } }, configurable: true, writable: true });
// The page: work in progress on it, by [data-unsent] name. No boxes.
let markers: string[] = [];
Object.defineProperty(globalThis, "document", { configurable: true, writable: true, value: {
  querySelectorAll: (sel: string) => (sel === "[data-unsent]" ? markers.map((unsent) => ({ dataset: { unsent } })) : []),
} });

const u = await import("../web/lib/app-update.js");
// The error Next.js throws when the server does not know an action: the same module Next uses, so instanceof works.
const { UnrecognizedActionError } = await import("../web/node_modules/next/dist/client/components/unrecognized-action-error.js");
const outOfDate = () => new UnrecognizedActionError('Server Action "abc" was not found on the server.');

beforeEach(() => { store.items.clear(); store.full = false; reloads = 0; markers = []; now += 3_600_000; Date.now = () => now; });
afterEach(() => { Date.now = realNow; });

test("an ordinary error does not reload", () => {
  assert.equal(u.reloadIfOutOfDate(new Error("network down")), false);
  assert.equal(u.reloadIfOutOfDate(null), false);
  assert.equal(reloads, 0);
});

test("an older version reloads once, and the new page says so once", () => {
  assert.equal(u.reloadIfOutOfDate(outOfDate()), true);
  assert.equal(reloads, 1);
  assert.equal(u.takeUpdateNote(), true);
  assert.equal(u.takeUpdateNote(), false, "only once");
});

test("never a second reload within a minute, so it can't loop", () => {
  assert.equal(u.reloadIfOutOfDate(outOfDate()), true);
  now += 30_000;
  assert.equal(u.reloadIfOutOfDate(outOfDate()), false);
  assert.equal(u.reloadForUpdate(false), false);
  assert.equal(reloads, 1);
  now += 31_000;
  assert.equal(u.reloadForUpdate(false), true, "a minute later it may reload again");
  assert.equal(reloads, 2);
});

test("a reload when the app comes back on screen shows no note", () => {
  assert.equal(u.reloadForUpdate(false), true);
  assert.equal(u.takeUpdateNote(), false);
});

test("something the page did by itself reloads without a note", () => {
  assert.equal(u.reloadIfOutOfDate(outOfDate(), false), true);
  assert.equal(reloads, 1);
  assert.equal(u.takeUpdateNote(), false);
});

test("the note is not shown if the new page took over 2 minutes to open", () => {
  u.reloadIfOutOfDate(outOfDate());
  now += 3 * 60_000;
  assert.equal(u.takeUpdateNote(), false);
});

test("what was typed is saved before the reload, and only while the part of the page is there", () => {
  const order: string[] = [];
  const stop = u.keepOnUpdate(() => { order.push("saved"); u.keepDraft("chat", { text: "Hi Saathi", photo: null }); });
  const realReload = location.reload;
  location.reload = () => { order.push("reloaded"); };
  try {
    assert.equal(u.reloadIfOutOfDate(outOfDate()), true);
  } finally {
    location.reload = realReload;
  }
  assert.deepEqual(order, ["saved", "reloaded"]);
  assert.deepEqual(u.peekDraft("chat"), { text: "Hi Saathi", photo: null });
  stop();
  store.items.clear(); now += 61_000;
  u.reloadForUpdate(false);
  assert.equal(u.peekDraft("chat"), null, "a part of the page that is gone saves nothing");
});

test("a saver that fails does not stop the reload", () => {
  const stop = u.keepOnUpdate(() => { throw new Error("broken"); });
  try {
    assert.equal(u.reloadForUpdate(true), true);
    assert.equal(reloads, 1);
  } finally {
    stop();
  }
});

test("drafts: peek leaves the copy, drop removes it, and an old copy is ignored", () => {
  assert.equal(u.keepDraft("plan-change", { picked: ["time"], note: "shop closes late" }), true);
  assert.deepEqual(u.peekDraft("plan-change"), { picked: ["time"], note: "shop closes late" });
  assert.deepEqual(u.peekDraft("plan-change"), { picked: ["time"], note: "shop closes late" }, "still there");
  u.dropDraft("plan-change");
  assert.equal(u.peekDraft("plan-change"), null);
  u.keepDraft("chat", { text: "old" });
  now += 11 * 60_000;
  assert.equal(u.peekDraft("chat"), null, "older than 10 minutes");
});

test("if the browser can't store the reload, it doesn't reload (it couldn't rule out a loop)", () => {
  store.full = true;
  assert.equal(u.reloadIfOutOfDate(outOfDate()), false);
  assert.equal(reloads, 0);
  assert.equal(u.keepDraft("chat", { text: "x" }), false);
});

test("a reload that came back with the same version is not tried again for 10 minutes", () => {
  process.env.APP_VERSION = "v1"; // as in a live build, which has its own version
  try {
    assert.equal(u.appVersion(), "v1");
    assert.equal(u.reloadIfOutOfDate(outOfDate()), true);
    assert.equal(u.takeUpdateNote(), true, "taking the note keeps the version it reloaded from");
    now += 9 * 60_000; // long after the one-minute rule
    assert.equal(u.reloadForUpdate(false), false, "still v1 after the reload: reloading again would not help yet");
    assert.equal(reloads, 1);
    now += 61_000; // 10 minutes after that reload: worth one more try (the live site may have caught up)
    assert.equal(u.reloadForUpdate(false), true);
    assert.equal(reloads, 2);
    store.items.set("hrp-update", JSON.stringify({ at: now - 2 * 60_000, note: false, from: "v0" }));
    assert.equal(u.reloadForUpdate(false), true, "a reload from an older version is fine");
  } finally {
    delete process.env.APP_VERSION;
  }
});

test("a damaged copy in the browser is treated as nothing", () => {
  store.items.set("hrp-update", "{not json");
  assert.equal(u.takeUpdateNote(), false);
  assert.equal(u.reloadForUpdate(false), true, "a damaged record does not block the reload");
  store.items.set("hrp-draft:chat", "[1,2");
  assert.equal(u.peekDraft("chat"), null);
});

test("a kept draft comes back only for the person it belongs to; someone else's is deleted", () => {
  u.keepDraft("chat", { text: "my sugar was 180" }, "signup-A");
  assert.equal(u.peekDraft("chat", "signup-B"), null, "another person on the same phone");
  assert.equal(store.items.has("hrp-draft:chat"), false, "and it is gone, not just hidden");
  u.keepDraft("chat", { text: "my sugar was 180" }, "signup-A");
  assert.deepEqual(u.peekDraft("chat", "signup-A"), { text: "my sugar was 180" });
  assert.deepEqual(u.peekDraft("chat", "signup-A"), { text: "my sugar was 180" }, "the same answer twice (React may ask twice)");
});

test("a draft kept by the version before drafts had an owner still comes back once", () => {
  store.items.set("hrp-draft:chat", JSON.stringify({ at: now, value: { text: "Hi Saathi" } })); // no owner
  assert.deepEqual(u.peekDraft("chat", "signup-A"), { text: "Hi Saathi" });
});

test("an old, damaged or empty draft is deleted when looked at", () => {
  u.keepDraft("plan-change", { picked: ["time"], note: "" }, "signup-A");
  now += 10 * 60_000;
  assert.equal(u.peekDraft("plan-change", "signup-A"), null);
  assert.equal(store.items.has("hrp-draft:plan-change"), false);
  store.items.set("hrp-draft:chat", "{broken");
  assert.equal(u.peekDraft("chat", "signup-A"), null);
  assert.equal(store.items.has("hrp-draft:chat"), false);
});

test("at log-out every kept draft goes; when a page opens, only the old ones", () => {
  u.keepDraft("chat", { text: "new" }, "signup-A");
  store.items.set("hrp-draft:plan-change", JSON.stringify({ at: now - 11 * 60_000, owner: "signup-A", value: {} }));
  store.items.set("hrp-draft:place", "{broken");
  store.items.set("hrp-update", JSON.stringify({ at: now, note: true, from: "v1" }));
  u.dropDrafts("old");
  assert.deepEqual([...store.items.keys()].sort(), ["hrp-draft:chat", "hrp-update"], "the fresh draft and the reload record stay");
  u.dropDrafts("all");
  assert.deepEqual([...store.items.keys()], ["hrp-update"], "no draft left, the reload record stays");
});

test("care team pages: a failed send reloads only when nothing else on the page is unsaved", () => {
  assert.equal(u.reloadIfSafe(new Error("timed out"), "draft"), false, "an ordinary error: not about the version");
  markers = ["draft"]; // only this send's own marker, while it is running
  assert.equal(u.reloadIfSafe(outOfDate(), "draft"), "reloading");
  assert.equal(reloads, 1);
  assert.equal(u.takeUpdateNote(), true, "the new page says the app was updated");
  now += 61_000;
  markers = ["draft", "review"]; // a progress review is still running on the same page
  assert.equal(u.reloadIfSafe(outOfDate(), "draft"), "by-hand", "no reload: the page says to save, then reload");
  assert.equal(reloads, 1);
  markers = ["draft"];
  store.items.set("hrp-update", JSON.stringify({ at: now - 30_000, note: false, from: "" }));
  assert.equal(u.reloadIfSafe(outOfDate(), "draft"), "by-hand", "reloaded a moment ago: by hand, never a loop");
  assert.equal(reloads, 1);
});

test("the page counts as unsent while any work is in progress on it", () => {
  assert.equal(u.unsent(), false);
  markers = ["photo"];
  assert.equal(u.unsent(), true);
  assert.equal(u.unsent("photo"), false, "except the caller's own");
  markers = ["photo", "chat"];
  assert.equal(u.unsent("photo"), true);
});
