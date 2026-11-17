// Bug reports: the payload has exactly the allowed keys and never any tree data.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildReport, describeAgent, mailtoLink, reportText, PAYLOAD_KEYS, DIAGNOSTIC_KEYS, REPORT_URL, REPORT_EMAIL, MAX_DESCRIPTION } from "../public/src/report.js";

const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const facts = { version: "0.6", build: "0123456789abcdef", userAgent: ANDROID, installed: true, lang: "mk", latin: false, screen: "settings" };

test("the payload has exactly the allowed keys", () => {
  const r = buildReport({ description: "The button does nothing", contact: "teodora@example.test", ...facts });
  assert.ok(r.ok);
  assert.deepEqual(Object.keys(r.payload), PAYLOAD_KEYS);
  assert.deepEqual(Object.keys(r.payload.diagnostics), DIAGNOSTIC_KEYS);
  assert.equal(r.payload.app, "steblo");
  assert.equal(r.payload.category, "bug");
});

test("an empty contact is left out, and extra facts never travel", () => {
  const r = buildReport({ description: "x", ...facts, people: [{ id: "a1b2", name: "Danilo Novakov" }], backup: "{}", tree: {} });
  assert.deepEqual(Object.keys(r.payload), ["app", "category", "description", "diagnostics"]);
  assert.ok(!JSON.stringify(r.payload).includes("Danilo"));
  assert.ok(!JSON.stringify(r.payload).includes("a1b2"));
});

test("the facts are read from the user agent and the app", () => {
  assert.deepEqual(describeAgent(ANDROID), { os: "Android 14", browser: "Chrome 126" });
  assert.deepEqual(describeAgent(IPHONE), { os: "iOS 17.5", browser: "Safari 17" });
  assert.equal(describeAgent("").os, "unknown OS");
  const d = buildReport({ description: "x", ...facts }).payload.diagnostics;
  assert.equal(d.appVersion, "0.6 (release 01234567)");
  assert.equal(d.platform, "Android 14 · Chrome 126");
  assert.equal(d.network, "installed");
  assert.equal(d.route, "settings · mk");
  assert.equal(buildReport({ description: "x", ...facts, installed: false, latin: true }).payload.diagnostics.route, "settings · mk-Latn");
  assert.equal(buildReport({ description: "x", ...facts, build: null }).payload.diagnostics.appVersion, "0.6");
});

test("the rows shown to the person are the facts sent", () => {
  const r = buildReport({ description: "x", ...facts });
  const shown = r.rows.map(row => row[1]).join("|");
  for (const v of Object.values(r.payload.diagnostics)) for (const part of v.split(" · ")) assert.ok(shown.includes(part), part);
});

test("limits: the words are required and at most 2000 characters", () => {
  assert.equal(buildReport({ description: "   ", ...facts }).error, "empty");
  assert.equal(buildReport({ description: "a".repeat(MAX_DESCRIPTION + 1), ...facts }).error, "too_long");
  assert.ok(buildReport({ description: "a".repeat(MAX_DESCRIPTION), ...facts }).ok);
  assert.equal(buildReport({ description: "x", contact: "c".repeat(201), ...facts }).error, "contact_too_long");
});

test("the mail fallback is hidden while REPORT_EMAIL is empty", () => {
  assert.equal(REPORT_EMAIL, "");
  const { payload } = buildReport({ description: "It froze", contact: "ema", ...facts });
  assert.equal(mailtoLink(payload), null);
  const link = mailtoLink(payload, "help@example.test");
  assert.match(link, /^mailto:help@example\.test\?subject=/);
  assert.ok(decodeURIComponent(link).includes("It froze"));
  assert.ok(reportText(payload).includes("Contact: ema"));
});

test("the endpoint is the one tally-signal listens on", () => {
  assert.equal(REPORT_URL, "https://tally.lll.mk/api/report");
});

test("the security policy allows only tally.lll.mk beyond the page itself", () => {
  const csp = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8")).headers.flatMap(h => h.headers).find(h => h.key === "Content-Security-Policy").value;
  assert.match(csp, /connect-src 'self' https:\/\/tally\.lll\.mk;/);
  assert.equal([...csp.matchAll(/https?:\/\/[^\s;]+/g)].length, 1);
});
