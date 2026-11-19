// The landing page: language toggle, the install button, the sample tree, the bug report form.
// Same strings and transliteration as the app (ui/i18n.js); landing text lives under landing.* in strings/.
import { createI18n } from "./i18n.js";
import { svg, $, $$ } from "./dom.js";
import { toLatin } from "../src/names.js";
import { detectPlatform } from "../src/platform.js";
import { createReportForm } from "./report-form.js";

const KEY = "steblo-landing-lang";
const readChoice = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && ["mk", "en"].includes(saved.lang)) return { lang: saved.lang, latin: !!saved.latin };
  } catch { /* storage may be blocked: use the default */ }
  return { lang: "mk", latin: false };
};
const saveChoice = choice => { try { localStorage.setItem(KEY, JSON.stringify(choice)); } catch { /* fine */ } };

// the sample tree: invented people only (given name, surname, birth year)
const PEOPLE = [
  { id: "adam", g: "Адам", s: "Новаков", y: 1938, x: 24, row: 0 },
  { id: "lea", g: "Леа", s: "", y: 1941, x: 164, row: 0 },
  { id: "danilo", g: "Данило", s: "Новаков", y: 1966, x: 24, row: 1, focus: true },
  { id: "teodora", g: "Теодора", s: "", y: 1968, x: 164, row: 1 },
  { id: "miro", g: "Миро", s: "Новаков", y: 1992, x: 24, row: 2 },
  { id: "ema", g: "Ема", s: "Новаков", y: 1995, x: 164, row: 2 },
];
// English reads the names in Latin letters, like the Latin mode
const nameText = (i18n, s) => (i18n.lang === "en" ? toLatin(s) : i18n.text(s));
const CARD_W = 112, CARD_H = 52, TOP = 118, GAP = 112;

function sampleTree(i18n) {
  const cy = row => TOP + row * GAP;
  const mid = 150;
  const links = [
    // the parents are a couple; their child is Danilo
    svg("path", { class: "mock-link marriage", d: `M${24 + CARD_W} ${cy(0) + CARD_H / 2}H164` }),
    svg("path", { class: "mock-link", d: `M${mid} ${cy(0) + CARD_H / 2}V${cy(1) - 28}H${24 + CARD_W / 2}V${cy(1)}` }),
    svg("path", { class: "mock-link marriage", d: `M${24 + CARD_W} ${cy(1) + CARD_H / 2}H164` }),
    svg("path", { class: "mock-link", d: `M${mid} ${cy(1) + CARD_H / 2}V${cy(2) - 28}H${24 + CARD_W / 2}V${cy(2)}M${mid} ${cy(2) - 28}H${164 + CARD_W / 2}V${cy(2)}` }),
  ];
  const cards = PEOPLE.map(p => svg("g", { class: p.focus ? "mock-card is-focus" : "mock-card", transform: `translate(${p.x} ${cy(p.row)})` },
    svg("rect", { width: CARD_W, height: CARD_H, rx: 12 }),
    svg("text", { class: "mock-name", x: 12, y: p.s ? 22 : 26 }, nameText(i18n, p.g)),
    p.s ? svg("text", { class: "mock-sur", x: 12, y: 37 }, nameText(i18n, p.s)) : null,
    svg("text", { class: "mock-year", x: CARD_W - 10, y: 18, "text-anchor": "end" }, String(p.y))));
  return svg("svg", { viewBox: "0 0 300 560", class: "mock", "aria-hidden": "true", focusable: "false" },
    svg("rect", { class: "mock-body", x: 1, y: 1, width: 298, height: 558, rx: 40 }),
    svg("rect", { class: "mock-screen", x: 10, y: 10, width: 280, height: 540, rx: 32 }),
    svg("rect", { class: "mock-notch", x: 112, y: 20, width: 76, height: 8, rx: 4 }),
    svg("rect", { class: "mock-pill", x: 28, y: 48, width: 244, height: 36, rx: 18 }),
    svg("text", { class: "mock-brand", x: 46, y: 71 }, "STEBLO"),
    svg("g", { class: "mock-dock" }, [0, 1, 2].map(k => svg("circle", { cx: 196 + k * 24, cy: 66, r: 5 }))),
    ...links, ...cards);
}

async function main() {
  const i18n = await createI18n(readChoice());
  const report = createReportForm({ i18n, screen: "landing" });
  $("#report-mount").append(report.node);

  const meta = $('meta[name="description"]');
  const phone = $("#phone");
  // What's new: the latest three show, the rest (still in the page) open from the button
  const logItems = $$("#changelog-list > li");
  const logMore = $("#log-more");
  let logAll = false;
  function syncLog() {
    logItems.forEach((li, i) => { li.hidden = !logAll && i >= 3; });
    logMore.hidden = logItems.length <= 3;
    logMore.textContent = i18n.t(logAll ? "landing.changelog.fewer" : "landing.changelog.more");
    logMore.setAttribute("aria-expanded", String(logAll));
  }
  logMore.addEventListener("click", () => { logAll = !logAll; syncLog(); });
  function render() {
    i18n.apply(document);
    syncLog();
    document.title = i18n.t("landing.docTitle");
    meta.setAttribute("content", i18n.t("landing.description"));
    phone.replaceChildren(sampleTree(i18n));
    for (const b of $$(".lang")) b.setAttribute("aria-pressed", String(b.dataset.lang === i18n.lang && (b.dataset.lang === "en" || (b.dataset.latin === "1") === i18n.latin)));
    report.apply();
  }
  for (const b of $$(".lang")) b.addEventListener("click", async () => {
    const choice = { lang: b.dataset.lang, latin: b.dataset.latin === "1" };
    await i18n.set(choice);
    saveChoice(choice);
    render();
  });
  render();

  // ---------- install: the browser's prompt where there is one, the iPhone steps, else a link into the app
  const install = $("#install-btn"), open = $("#open-link"), hint = $("#install-hint"), steps = $("#ios-steps");
  const platform = detectPlatform({
    userAgent: navigator.userAgent, platform: navigator.platform, maxTouchPoints: navigator.maxTouchPoints,
    standaloneMedia: matchMedia("(display-mode: standalone)").matches, navigatorStandalone: navigator.standalone,
  });
  let prompt = null;
  function showInstall() {
    const canPrompt = !!prompt && !platform.standalone;
    const iosSteps = platform.ios && !platform.standalone;
    install.hidden = !canPrompt;
    steps.hidden = !iosSteps;
    open.hidden = iosSteps;
    open.classList.toggle("quiet", canPrompt);
    hint.hidden = canPrompt || iosSteps || platform.standalone;
  }
  window.addEventListener("beforeinstallprompt", event => { event.preventDefault(); prompt = event; showInstall(); });
  window.addEventListener("appinstalled", () => { prompt = null; platform.standalone = true; showInstall(); });
  install.addEventListener("click", async () => {
    if (!prompt) return;
    prompt.prompt();
    await prompt.userChoice.catch(() => {});
    prompt = null;
    showInstall();
  });
  showInstall();

  // the same worker as the app's, so this page works offline too
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
}
main();
