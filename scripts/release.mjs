// Writes public/sw-files.js: every served file, plus a version hash of their contents (R15).
// Run `npm run release` after any change in public/. The output is committed.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const publicDir = fileURLToPath(new URL("../public/", import.meta.url));

// Not cached: the worker itself, its list, and the old spike's self-removing stub.
export const NOT_CACHED = new Set(["sw.js", "sw-files.js", "spike/sw.js"]);

export function servedFiles(dir = publicDir) {
  const out = [];
  const walk = d => {
    for (const name of readdirSync(d).sort()) {
      const full = join(d, name);
      if (statSync(full).isDirectory()) walk(full);
      else {
        const path = relative(dir, full).split(sep).join("/");
        if (name !== ".DS_Store" && !NOT_CACHED.has(path)) out.push(path);
      }
    }
  };
  walk(dir);
  return out.sort();
}

export function versionOf(files, dir = publicDir) {
  const hash = createHash("sha256");
  for (const path of files) {
    hash.update(`${path}\0`);
    hash.update(readFileSync(join(dir, path)));
    hash.update("\0");
  }
  return hash.digest("hex").slice(0, 16);
}

export function render(files, version) {
  return `// Written by scripts/release.mjs. Do not edit: run \`npm run release\` after any change in public/.\n`
    + `self.STEBLO_RELEASE = ${JSON.stringify({ version, files }, null, 2)};\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // the landing page carries its default text in the HTML itself: refresh it before hashing
  execFileSync(process.execPath, [fileURLToPath(new URL("./prerender-landing.mjs", import.meta.url))], { stdio: "inherit" });
  const files = servedFiles();
  const version = versionOf(files);
  writeFileSync(join(publicDir, "sw-files.js"), render(files, version));
  console.log(`sw-files.js: ${files.length} files, version ${version}`);
}
