// A bug report: what is sent, and nothing else. Pure, so a test can pin the exact keys.
// The payload never holds tree data: no names, ids, records or backups, only the words the person
// typed and a few facts about the app and the phone. The shape is the one tally-signal expects.
export const REPORT_URL = "https://tally.lll.mk/api/report";
/** Where the "send by email" fallback goes. Empty hides the fallback. */
export const REPORT_EMAIL = "";
export const MAX_DESCRIPTION = 2000;
export const MAX_CONTACT = 200;

export const PAYLOAD_KEYS = ["app", "category", "description", "contact", "diagnostics"];
export const DIAGNOSTIC_KEYS = ["appVersion", "platform", "network", "route"];

/** { os, browser } from a user agent string, e.g. { os: "Android 14", browser: "Chrome 126" }. */
export function describeAgent(userAgent = "") {
  const ua = String(userAgent);
  const grab = re => ua.match(re)?.[1]?.replace(/_/g, ".");
  let os = "unknown OS";
  if (/android/i.test(ua)) os = `Android ${grab(/Android (\d+)/i) ?? ""}`.trim();
  else if (/iphone|ipad|ipod/i.test(ua)) os = `iOS ${grab(/OS (\d+[_.]\d+)/i) ?? ""}`.trim();
  else if (/windows/i.test(ua)) os = "Windows";
  else if (/mac os x/i.test(ua)) os = "macOS";
  else if (/cros/i.test(ua)) os = "ChromeOS";
  else if (/linux/i.test(ua)) os = "Linux";
  let browser = "unknown browser";
  const pick = (name, re) => { const v = grab(re); browser = v ? `${name} ${v}` : name; };
  if (/edg(e|a|ios)?\//i.test(ua)) pick("Edge", /Edg(?:e|A|iOS)?\/(\d+)/i);
  else if (/samsungbrowser/i.test(ua)) pick("Samsung Internet", /SamsungBrowser\/(\d+)/i);
  else if (/opr\/|opera/i.test(ua)) pick("Opera", /OPR\/(\d+)/i);
  else if (/firefox|fxios/i.test(ua)) pick("Firefox", /(?:Firefox|FxiOS)\/(\d+)/i);
  else if (/chrome|crios/i.test(ua)) pick("Chrome", /(?:Chrome|CriOS)\/(\d+)/i);
  else if (/safari/i.test(ua)) pick("Safari", /Version\/(\d+)/i);
  return { os, browser };
}

/**
 * The facts that go with a report, as { label key, value } rows for showing and as the four
 * diagnostics tally-signal prints. facts: { version, build, userAgent, installed, lang, latin, screen }.
 */
export function diagnosticsOf(facts) {
  const { os, browser } = describeAgent(facts.userAgent);
  const language = facts.lang === "mk" && facts.latin ? "mk-Latn" : String(facts.lang || "en");
  const release = facts.build ? `${facts.version} (release ${String(facts.build).slice(0, 8)})` : String(facts.version);
  const mode = facts.installed ? "installed" : "browser";
  const screen = String(facts.screen || "unknown");
  return {
    rows: [
      ["report.factVersion", release],
      ["report.factPlatform", `${os} · ${browser}`],
      ["report.factMode", mode],
      ["report.factLanguage", language],
      ["report.factScreen", screen],
    ],
    // tally-signal prints these four as "v{appVersion} · {platform} · {network} · {route}"; network carries
    // installed/browser, and route carries the screen and the language.
    diagnostics: { appVersion: release, platform: `${os} · ${browser}`, network: mode, route: `${screen} · ${language}` },
  };
}

/** { ok: true, payload, rows } or { ok: false, error: "empty" | "too_long" | "contact_too_long" }. */
export function buildReport({ description, contact = "", ...facts }) {
  const text = String(description ?? "").trim();
  if (text.length === 0) return { ok: false, error: "empty" };
  if (text.length > MAX_DESCRIPTION) return { ok: false, error: "too_long" };
  const how = String(contact ?? "").trim();
  if (how.length > MAX_CONTACT) return { ok: false, error: "contact_too_long" };
  const { rows, diagnostics } = diagnosticsOf(facts);
  const payload = { app: "steblo", category: "bug", description: text };
  if (how) payload.contact = how;
  payload.diagnostics = diagnostics;
  return { ok: true, payload, rows };
}

/** The same report as plain text, for the mail fallback. */
export function reportText(payload) {
  const d = payload.diagnostics;
  return [payload.description, "", payload.contact ? `Contact: ${payload.contact}` : "", `${d.appVersion} · ${d.platform} · ${d.network} · ${d.route}`]
    .filter((line, i, all) => line !== "" || (i > 0 && all[i - 1] !== "")).join("\n").trim();
}

/** A mailto: link for the fallback, or null while REPORT_EMAIL is empty. */
export function mailtoLink(payload, email = REPORT_EMAIL) {
  if (!email) return null;
  return `mailto:${email}?subject=${encodeURIComponent("Steblo bug report")}&body=${encodeURIComponent(reportText(payload))}`;
}
