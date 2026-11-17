// Writes the default (Macedonian Cyrillic) landing text into public/index.html, so the page has its
// content before any script runs: no layout shift, and crawlers and LLMs read it without JS.
// ui/landing.js still re-applies the chosen language on load. Idempotent; run by `npm run release`.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("../public/", import.meta.url);
const escape = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function prerender(html, strings) {
  const t = key => {
    if (typeof strings[key] !== "string") throw new Error(`missing string ${key}`);
    return strings[key];
  };
  let out = html.replace(/(<([a-z0-9]+)\b[^>]*\bdata-i18n="([^"]+)"[^>]*>)([^<]*)(<\/\2>)/g,
    (_, open, _tag, key, _old, close) => `${open}${escape(t(key))}${close}`);
  out = out.replace(/(<[^>]*\bdata-i18n-label="([^"]+)"[^>]*?)(\saria-label="[^"]*")?(\s*\/?>)/g,
    (_, head, key, _old, end) => `${head} aria-label="${escape(t(key))}"${end}`);
  out = out.replace(/(<meta name="description" content=")[^"]*(")/, (_, a, b) => `${a}${escape(t("landing.description"))}${b}`);
  out = out.replace(/<title>[^<]*<\/title>/, `<title>${escape(t("landing.docTitle"))}</title>`);
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const strings = JSON.parse(readFileSync(new URL("strings/mk.json", root), "utf8"));
  const file = new URL("index.html", root);
  const before = readFileSync(file, "utf8");
  const after = prerender(before, strings);
  if (after !== before) writeFileSync(file, after);
  console.log(`index.html: ${after === before ? "up to date" : "prerendered"}`);
}
