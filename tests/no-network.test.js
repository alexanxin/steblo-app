// Guard: the app never talks to a server. Only the service worker fetches (its own files),
// ui/i18n.js reads the language files that ship with the app, and ui/report-form.js sends a bug report
// the person chose to send, to one address, with the words they typed and a few facts (tests/report.test.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { sources, code } from "./helpers/public-sources.js";

test("no network APIs outside sw", () => {
  const apis = /\b(fetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource)/;
  const allowed = new Set(["sw.js", "ui/i18n.js", "ui/report-form.js"]);
  const hits = sources().filter(f => !allowed.has(f.path) && apis.test(code(f.text))).map(f => f.path);
  assert.deepEqual(hits, []);
  const i18n = code(sources().find(f => f.path === "ui/i18n.js").text);
  assert.deepEqual(i18n.match(/fetch\s*\([^)]*\)/g), ["fetch(new URL(`../strings/${lang}.json`, import.meta.url)"], "i18n.js may only read its own language files");
  const form = code(sources().find(f => f.path === "ui/report-form.js").text);
  assert.equal(form.match(/\bfetch\s*\(/g).length, 1, "one request only");
  assert.match(form, /\bfetch\(REPORT_URL, \{ method: "POST"/, "and it goes to REPORT_URL");
});
