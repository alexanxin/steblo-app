// Shared by the guard tests: the app's own source files, without comments.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const publicDir = new URL("../../public/", import.meta.url).pathname;

export function sources() {
  const out = [];
  const walk = dir => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      const path = relative(publicDir, full).split(sep).join("/");
      if (path === "vendor") continue; // third-party code: checked by vendor.test.js
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.(js|mjs|html)$/.test(name)) out.push({ path, text: readFileSync(full, "utf8") });
    }
  };
  walk(publicDir);
  return out;
}

// code without comments, so a comment that names an API is not a use of it
export const code = text => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1").replace(/<!--[\s\S]*?-->/g, "");
