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

// ---------- the hero loop: two phones swap QR codes and their trees join. Invented people only.
// English reads the names in Latin letters, like the Latin mode
const nameText = (i18n, s) => (i18n.lang === "en" ? toLatin(s) : i18n.text(s));
// [given name, surname, birth year, x, y, shared]
const TREE_A = [["Адам", "Новаков", 1938, 24, 118], ["Леа", "", 1941, 164, 118],
  ["Данило", "Новаков", 1966, 24, 230], ["Теодора", "", 1968, 164, 230, true],
  ["Миро", "Новаков", 1992, 24, 342], ["Ема", "Новакова", 1995, 164, 342]];
const LINKS_A = [[true, "M136 144H164"], [false, "M150 144V202H80V230"], [true, "M136 256H164"], [false, "M150 256V314H80V342M150 314H220V342"]];
const TREE_B = [["Благој", "Илиевски", 1940, 24, 118], ["Сафка", "", 1944, 164, 118],
  ["Теодора", "Илиевска", 1968, 24, 230, true], ["Ива", "Илиевска", 1971, 164, 230]];
const LINKS_B = [[true, "M136 144H164"], [false, "M150 144V202H80V230M150 202H220V230"]];
const JOINED = [["Адам", "Новаков", 1938, 14, 120], ["Леа", "", 1941, 82, 120], ["Благој", "Илиевски", 1940, 156, 120], ["Сафка", "", 1944, 224, 120],
  ["Данило", "Новаков", 1966, 20, 230], ["Теодора", "Илиевска", 1968, 112, 230, true], ["Ива", "Илиевска", 1971, 224, 230],
  ["Миро", "Новаков", 1992, 20, 340], ["Ема", "Новакова", 1995, 112, 340]];
const LINKS_JOINED = [[true, "M76 142H82"], [false, "M79 142V200H51V230"], [true, "M218 142H224"], [false, "M221 142V200H143V230M221 200H255V230"],
  [true, "M82 252H112"], [false, "M97 252V310H51V340M97 310H143V340"]];
const CODE = "KTRM"; // the app shows four letters A-Z on both phones
const STEPS = [
  { name: "own", ms: 2600, title: "landing.loop.own.title", text: "landing.loop.own.text" },
  { name: "qr", ms: 4000, title: "landing.loop.qr.title", text: "landing.loop.qr.text" },
  { name: "code", ms: 2400, title: "landing.loop.code.title", text: "landing.loop.code.text" },
  { name: "match", ms: 2400, title: "landing.loop.match.title", text: "landing.loop.match.text" },
  { name: "joined", ms: 4200, title: "landing.loop.joined.title", text: "landing.loop.joined.text" },
];

function cards(i18n, people, links, small) {
  const w = small ? 62 : 112, h = small ? 44 : 52;
  return [
    ...links.map(([marriage, d]) => svg("path", { class: marriage ? "mock-link marriage" : "mock-link", d })),
    ...people.map(([g, s, y, x, top, shared]) => svg("g", { class: "mock-card" + (shared ? " is-shared" : "") + (small ? " is-small" : ""), transform: `translate(${x} ${top})` },
      svg("rect", { width: w, height: h, rx: small ? 9 : 12 }),
      svg("text", { class: "mock-name", x: small ? 7 : 12, y: small ? 15 : (s ? 22 : 26) }, nameText(i18n, g)),
      s ? svg("text", { class: "mock-sur", x: small ? 7 : 12, y: small ? 27 : 37 }, nameText(i18n, s)) : null,
      small ? svg("text", { class: "mock-year", x: 7, y: 38 }, String(y))
        : svg("text", { class: "mock-year", x: w - 10, y: 18, "text-anchor": "end" }, String(y)))),
  ];
}

const overlay = (cls, ...kids) => svg("g", { class: "mock-over " + cls }, svg("rect", { class: "mock-veil", x: 10, y: 96, width: 280, height: 420, rx: 4 }), ...kids);

function phone(i18n, owner, people, links) {
  const qrCells = svg("g", { transform: "translate(56 170)" });
  const node = svg("svg", { viewBox: "0 0 300 560", class: "mock", "aria-hidden": "true", focusable: "false" },
    svg("rect", { class: "mock-body", x: 1, y: 1, width: 298, height: 558, rx: 40 }),
    svg("rect", { class: "mock-screen", x: 10, y: 10, width: 280, height: 540, rx: 32 }),
    svg("rect", { class: "mock-notch", x: 112, y: 20, width: 76, height: 8, rx: 4 }),
    svg("rect", { class: "mock-pill", x: 28, y: 48, width: 244, height: 36, rx: 18 }),
    svg("text", { class: "mock-brand", x: 46, y: 71 }, "STEBLO"),
    svg("text", { class: "mock-owner", x: 256, y: 70, "text-anchor": "end" }, nameText(i18n, owner)),
    svg("g", { class: "mock-tree is-own" }, ...cards(i18n, people, links, false)),
    svg("g", { class: "mock-tree is-joined" }, ...cards(i18n, JOINED, LINKS_JOINED, true)),
    overlay("is-qr", qrCells, svg("text", { class: "mock-note", x: 150, y: 400, "text-anchor": "middle" }, i18n.t("landing.loop.showing"))),
    overlay("is-scan", svg("path", { class: "mock-bracket", d: "M60 200V170H90M210 170H240V200M240 340V370H210M90 370H60V340" }),
      svg("rect", { class: "mock-beam", x: 64, y: 180, width: 172, height: 3 }),
      svg("text", { class: "mock-note", x: 150, y: 400, "text-anchor": "middle" }, i18n.t("landing.loop.scanning"))),
    overlay("is-code", svg("text", { class: "mock-note", x: 150, y: 236, "text-anchor": "middle" }, i18n.t("landing.loop.same")),
      svg("text", { class: "mock-code", x: 150, y: 296, "text-anchor": "middle" }, CODE)));
  return { node, qrCells };
}

// a made-up QR frame: random modules plus the three finder squares
function drawQR(group) {
  const n = 21, s = 188 / n, kids = [svg("rect", { class: "mock-qr-bg", x: -12, y: -12, width: 212, height: 212, rx: 8 })];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    if ((i < 7 && (j < 7 || j > 13)) || (i > 13 && j < 7)) continue;
    if (Math.random() < 0.48) kids.push(svg("rect", { class: "mock-qr", x: j * s, y: i * s, width: s - 0.5, height: s - 0.5 }));
  }
  for (const [x, y] of [[0, 0], [146, 0], [0, 146]]) kids.push(
    svg("rect", { class: "mock-finder", x: x + 3, y: y + 3, width: 36, height: 36 }),
    svg("rect", { class: "mock-qr", x: x + 12, y: y + 12, width: 18, height: 18 }));
  group.replaceChildren(...kids);
}

// The loop runs on its own, stops while the tab is hidden, and has a pause button and a dot per step.
// With reduced motion it shows the joined tree and moves only when a dot is pressed.
function createLoop(i18n) {
  const root = $("#loop"), title = $("#loop-title"), text = $("#loop-text"), pause = $("#loop-pause");
  const dots = $$("#loop-dots button");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let a, b, step = still ? STEPS.length - 1 : 0, paused = still, timer = 0, flicker = 0, swap = 0;
  pause.hidden = still;

  function roles(aShows) {
    root.dataset.shows = aShows ? "a" : "b";
  }
  function clear() { clearTimeout(timer); clearTimeout(swap); clearInterval(flicker); }
  function show(i) {
    clear();
    step = i;
    const s = STEPS[i];
    root.dataset.step = s.name;
    title.dataset.i18n = s.title; title.textContent = i18n.t(s.title);
    text.dataset.i18n = s.text; text.textContent = i18n.t(s.text);
    dots.forEach((d, k) => d.setAttribute("aria-current", String(k === i)));
    if (s.name === "qr") {
      roles(true);
      const tick = () => { drawQR(a.qrCells); drawQR(b.qrCells); };
      tick();
      if (!still) flicker = setInterval(tick, 140);
      if (!paused) swap = setTimeout(() => roles(false), s.ms / 2);
    }
    if (!paused && !document.hidden) timer = setTimeout(() => show((i + 1) % STEPS.length), s.ms);
  }
  function setPaused(p) {
    paused = p;
    pause.dataset.i18nLabel = p ? "landing.loop.play" : "landing.loop.pause";
    pause.setAttribute("aria-label", i18n.t(pause.dataset.i18nLabel));
    pause.setAttribute("aria-pressed", String(p));
    show(step);
  }
  pause.addEventListener("click", () => setPaused(!paused));
  dots.forEach((d, k) => d.addEventListener("click", () => { if (!still) { paused = true; setPaused(true); } show(k); }));
  document.addEventListener("visibilitychange", () => { if (!document.hidden) show(step); else clear(); });

  return {
    render() {
      a = phone(i18n, "Данило", TREE_A, LINKS_A);
      b = phone(i18n, "Ива", TREE_B, LINKS_B);
      $("#phone-a").replaceChildren(a.node);
      $("#phone-b").replaceChildren(b.node);
      show(step);
    },
  };
}

async function main() {
  const i18n = await createI18n(readChoice());
  const report = createReportForm({ i18n, screen: "landing" });
  $("#report-mount").append(report.node);

  const meta = $('meta[name="description"]');
  const loop = createLoop(i18n);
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
    loop.render();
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
