// R15: the service worker's file list and version hash.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vm from "node:vm";
import { servedFiles, versionOf, render, NOT_CACHED } from "../scripts/release.mjs";

const publicDir = new URL("../public/", import.meta.url).pathname;
const release = () => {
  const self = {};
  vm.runInNewContext(readFileSync(join(publicDir, "sw-files.js"), "utf8"), { self });
  return self.STEBLO_RELEASE;
};

test("every served file is in sw-files.js", () => {
  const listed = new Set(release().files);
  const missing = servedFiles().filter(f => !listed.has(f));
  const extra = [...listed].filter(f => !servedFiles().includes(f));
  assert.deepEqual({ missing, extra }, { missing: [], extra: [] }, "sw-files.js is out of date: run `npm run release`");
});

test("the version hash is current", () => {
  assert.equal(release().version, versionOf(servedFiles()), "sw-files.js has a stale version: run `npm run release`");
});

test("the version hash changes when a file changes", () => {
  const dir = mkdtempSync(join(tmpdir(), "steblo-release-"));
  mkdirSync(join(dir, "ui"));
  writeFileSync(join(dir, "index.html"), "a");
  writeFileSync(join(dir, "ui", "app.js"), "b");
  const files = servedFiles(dir);
  assert.deepEqual(files, ["index.html", "ui/app.js"]);
  const before = versionOf(files, dir);
  assert.equal(versionOf(files, dir), before);
  writeFileSync(join(dir, "ui", "app.js"), "c");
  assert.notEqual(versionOf(files, dir), before);
  // a renamed file changes it too
  writeFileSync(join(dir, "ui", "app.js"), "b");
  writeFileSync(join(dir, "ui", "app2.js"), "");
  assert.notEqual(versionOf(servedFiles(dir), dir), before);
});

test("the worker and its list are not cached, the shell is", () => {
  const files = release().files;
  for (const f of NOT_CACHED) assert.ok(!files.includes(f), f);
  for (const f of ["index.html", "ui/app.js", "style.css", "manifest.webmanifest", "strings/en.json", "vendor/jsQR.js"]) assert.ok(files.includes(f), f);
  assert.match(render(["a"], "v"), /"version": "v"/);
});
