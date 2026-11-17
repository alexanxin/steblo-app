// Steblo service worker (R15). Serves the app from a cache that belongs to one release.
// A new release installs next to the old one and waits; the app's Update button sends "skipWaiting".
importScripts("sw-files.js");
const { version, files } = self.STEBLO_RELEASE;
const PREFIX = "steblo-";
const CACHE = PREFIX + version;
const ROOT = new URL("./", self.location).href;
const urlOf = path => new URL(path, ROOT).href;

self.addEventListener("install", event => {
  // every listed file or none: one failure rejects, the half-filled cache is deleted, and the old release stays
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(CACHE);
      await Promise.all(files.map(async path => {
        const response = await fetch(new Request(urlOf(path), { cache: "reload" }));
        if (!response.ok) throw new Error(`${path}: ${response.status}`);
        await cache.put(urlOf(path), response);
      }));
    } catch (error) {
      await caches.delete(CACHE);
      throw error;
    }
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener("message", event => {
  if (event.data === "skipWaiting") self.skipWaiting();
  else if (event.data === "version") event.ports[0]?.postMessage({ version });
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // a folder address ("/" or "/app/") is that folder's index.html
    const wanted = request.mode === "navigate" && url.pathname.endsWith("/") ? urlOf(`${url.pathname.slice(1)}index.html`) : request;
    const hit = await cache.match(wanted, { ignoreSearch: true });
    return hit || fetch(request);
  })());
});
