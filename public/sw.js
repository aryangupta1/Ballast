/* Ballast service worker — offline after the first load, nothing else. */

/**
 * The cache is keyed to the deployment. The page registers this file as `/sw.js?v=<build>`,
 * so a new deploy produces a new worker, a new cache, and the old one is deleted on
 * activate. Without that, a shipped build leaves the previous build's chunks cached
 * forever and a returning tab can end up asking for files that no longer exist.
 */
const VERSION = new URL(self.location.href).searchParams.get("v") || "dev";
const CACHE = `ballast-${VERSION}`;
const SHELL = ["/", "/board", "/commitments", "/balance", "/review", "/settings", "/checkin"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL).catch(() => undefined))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // navigations: network first, then this exact page, then the nearest useful shell
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(async () => {
          const exact = await caches.match(request);
          if (exact) return exact;
          // an app URL falls back to the board, not the marketing page
          const fallback = url.pathname === "/" ? "/" : "/board";
          return (await caches.match(fallback)) || (await caches.match("/"));
        })
    );
    return;
  }

  // build assets: cache first, they are content-hashed
  event.respondWith(
    caches.match(request).then(
      (hit) =>
        hit ||
        fetch(request).then((response) => {
          if (response.ok && response.type === "basic") {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
    )
  );
});
