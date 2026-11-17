// Registers the service worker, tells the app which release it runs, and checks for a newer one (R15).
export const APP_VERSION = "0.6";

/** The release hash of the worker that controls this page, or null (no worker yet, or it did not answer). */
export function readBuild() {
  const controller = globalThis.navigator?.serviceWorker?.controller;
  if (!controller) return Promise.resolve(null);
  return new Promise(resolve => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => resolve(null), 1500);
    channel.port1.onmessage = event => { clearTimeout(timer); resolve(event.data?.version ?? null); };
    controller.postMessage("version", [channel.port2]);
  });
}

export function createUpdater(ctx) {
  const supported = "serviceWorker" in navigator;
  let reg = null;
  let reloading = false;
  let build = null; // the installed release's hash, asked of the worker that controls this page
  const listeners = new Set();
  const waiting = () => (navigator.serviceWorker.controller && reg?.waiting) || null;
  const changed = () => { for (const fn of listeners) fn(); };

  const offer = () => {
    const worker = waiting();
    if (!worker) return;
    ctx.notify(ctx.t("update.ready"), { sticky: true, action: { label: ctx.t("update.apply"), run: apply } });
  };
  function apply() {
    const worker = waiting();
    if (worker) worker.postMessage("skipWaiting");
  }
  const track = worker => {
    worker.addEventListener("statechange", () => {
      // a worker waiting while another controls the page is an update; the very first install is not
      if (worker.state === "installed" && navigator.serviceWorker.controller) { offer(); changed(); }
    });
  };

  // "latest", "update" (one is ready to apply), "offline", "failed" or "unsupported"
  async function check() {
    if (!supported || !reg) return "unsupported";
    if (waiting()) return "update";
    try { await reg.update(); } catch { return "offline"; }
    const installing = reg.installing;
    if (installing && installing.state !== "installed" && installing.state !== "activated") {
      const state = await new Promise(resolve => {
        const done = () => { if (["installed", "activated", "redundant"].includes(installing.state)) resolve(installing.state); };
        installing.addEventListener("statechange", done);
        done();
      });
      if (state === "redundant") return "failed";
    }
    if (waiting()) { offer(); return "update"; }
    return "latest";
  }

  function start() {
    if (!supported) return;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (reloading) return;
      reloading = true;
      location.reload();
    });
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).then(registration => {
      reg = registration;
      if (reg.installing) track(reg.installing);
      reg.addEventListener("updatefound", () => track(reg.installing));
      offer();
      // look for a new release whenever the app comes back to the front
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState !== "visible") return;
        reg.update().catch(() => {});
        offer();
      });
      changed();
    }).catch(() => {});
  }

  return {
    start, check, apply,
    supported,
    get ready() { return !!waiting(); },
    build: async () => (build ??= await readBuild()),
    onChange: fn => { listeners.add(fn); return () => listeners.delete(fn); },
  };
}
