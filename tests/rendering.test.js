// Guards: no HTML strings, no style attributes (the CSP has no 'unsafe-inline'), same keys in every language file.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { sources, code } from "./helpers/public-sources.js";

test("no innerHTML and no style attributes in public/", () => {
  const bad = /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\bstyle\s*=|setAttribute\(\s*["']style["']|\.style\.cssText/;
  const hits = sources().filter(f => bad.test(code(f.text))).map(f => f.path);
  assert.deepEqual(hits, []);
});

test("strings files have the same keys", () => {
  const dir = new URL("../public/strings/", import.meta.url);
  const keys = name => Object.keys(JSON.parse(readFileSync(new URL(name, dir), "utf8"))).sort();
  const files = readdirSync(dir).filter(f => f.endsWith(".json"));
  for (const f of files) assert.deepEqual(keys(f), keys("en.json"), f);
});
