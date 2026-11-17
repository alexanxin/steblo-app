// Guard: the app never talks to a server. Only the service worker fetches (its own files),
// and ui/i18n.js reads the language files that ship with the app.
import { test } from "node:test";
import assert from "node:assert/strict";
import { sources, code } from "./helpers/public-sources.js";

test("no network APIs outside sw", () => {
  const apis = /\b(fetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource)/;
  const allowed = new Set(["sw.js", "ui/i18n.js"]);
  const hits = sources().filter(f => !allowed.has(f.path) && apis.test(code(f.text))).map(f => f.path);
  assert.deepEqual(hits, []);
  const i18n = code(sources().find(f => f.path === "ui/i18n.js").text);
  assert.deepEqual(i18n.match(/fetch\s*\([^)]*\)/g), ["fetch(`strings/${lang}.json`)"], "i18n.js may only read its own language files");
});
