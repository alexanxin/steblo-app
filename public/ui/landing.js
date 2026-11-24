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

const overlay = (cls, ...kids) => svg("g", { class: "mock-over " + cls }, svg("rect", { class: "mock-veil", x: 10, y: 96, width: 280, height: 490, rx: 4 }), ...kids);

function phone(i18n, owner, people, links) {
  const square = owner !== "Данило";
  const qrCells = svg("g", { transform: "translate(56 170)" });
  const glare = `glare-${owner === "Данило" ? "a" : "b"}`;
  // only the screen: the phone around it is the Blender render (public/hero/phones.webp)
  const node = svg("svg", { viewBox: "10 10 280 606", class: "mock", "aria-hidden": "true", focusable: "false" },
    svg("defs", {}, svg("linearGradient", { id: glare, x1: 0, y1: 0, x2: 1, y2: 1 },
      svg("stop", { offset: 0, class: "mock-glare-on" }), svg("stop", { offset: 0.45, class: "mock-glare-off" }))),
    svg("rect", { class: "mock-screen", x: 10, y: 10, width: 280, height: 606, rx: square ? 14 : 32 }),
    // the two phones differ: a rounded one with a camera pill, a squarer one with a hole-punch camera
    square ? svg("circle", { class: "mock-island", cx: 150, cy: 27, r: 7 })
      : svg("rect", { class: "mock-island", x: 116, y: 18, width: 68, height: 20, rx: 10 }),
    svg("rect", { class: "mock-home", x: 105, y: 604, width: 90, height: 4, rx: 2 }),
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
      svg("text", { class: "mock-code", x: 150, y: 296, "text-anchor": "middle" }, CODE)),
    svg("rect", { class: "mock-glare", x: 10, y: 10, width: 280, height: 606, rx: square ? 14 : 32, fill: `url(#${glare})` }));
  return { node, qrCells };
}

// Where the screens sit in phones.webp, as fractions of the image: top left, top right, bottom right,
// bottom left. Printed by scripts/hero-phones.py; render again and paste if the scene changes.
const HERO = {
  a: [[0.21254, 0.05261], [0.44335, 0.11707], [0.31076, 0.88989], [0.04532, 0.80311]],
  b: [[0.53309, 0.11707], [0.7639, 0.05261], [0.93112, 0.80311], [0.66568, 0.88989]],
};

// The CSS transform that maps a w x h box onto the quad q (pixels): a plane homography as matrix3d.
function quadTransform(w, h, q) {
  const src = [[0, 0], [w, 0], [w, h], [0, h]], a = [], b = [];
  src.forEach(([x, y], i) => {
    const [X, Y] = q[i];
    a.push([x, y, 1, 0, 0, 0, -x * X, -y * X]); b.push(X);
    a.push([0, 0, 0, x, y, 1, -x * Y, -y * Y]); b.push(Y);
  });
  for (let c = 0; c < 8; c++) { // Gaussian elimination with partial pivoting
    let p = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    [a[c], a[p]] = [a[p], a[c]]; [b[c], b[p]] = [b[p], b[c]];
    for (let r = 0; r < 8; r++) {
      if (r === c) continue;
      const f = a[r][c] / a[c][c];
      for (let k = c; k < 8; k++) a[r][k] -= f * a[c][k];
      b[r] -= f * b[c];
    }
  }
  const m = b.map((v, i) => v / a[i][i]);
  return `matrix3d(${m[0]},${m[3]},0,${m[6]},${m[1]},${m[4]},0,${m[7]},0,0,1,0,${m[2]},${m[5]},0,1)`;
}

// lay the two live screens onto the render, and the hopping dots between them
function placeScreens() {
  const box = $(".phones"), w = box.clientWidth, h = box.clientHeight;
  if (!w || !h) return;
  const px = q => q.map(([x, y]) => [x * w, y * h]);
  $("#phone-a").style.transform = quadTransform(280, 606, px(HERO.a));
  $("#phone-b").style.transform = quadTransform(280, 606, px(HERO.b));
  const mid = pts => pts.reduce(([sx, sy], [x, y]) => [sx + x / pts.length, sy + y / pts.length], [0, 0]);
  const [bx, by] = mid([HERO.a[1], HERO.a[2], HERO.b[0], HERO.b[3]]);
  const beams = $(".beams");
  beams.style.left = `${bx * w}px`;
  beams.style.top = `${by * h}px`;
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
  const root = $("#loop"), caps = $$("#loop-cap > p"), pause = $("#loop-pause");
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
    caps.forEach((p, k) => { p.classList.toggle("is-on", k === i); p.setAttribute("aria-hidden", String(k !== i)); });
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
  new ResizeObserver(placeScreens).observe($(".phones"));

  return {
    render() {
      a = phone(i18n, "Данило", TREE_A, LINKS_A);
      b = phone(i18n, "Ива", TREE_B, LINKS_B);
      $("#phone-a").replaceChildren(a.node);
      $("#phone-b").replaceChildren(b.node);
      placeScreens();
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
    // the Cyrillic title carries "(Steblo)" for Latin-letter searches; in Latin letters it would read "Steblo (Steblo)"
    const title = i18n.t("landing.docTitle");
    document.title = i18n.latin ? title.replace(" (Steblo)", "") : title;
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
