const CACHE_NAME = "memory-garden-v30";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css?v=30",
  "./suggestions.js?v=30",
  "./app.js?v=30",
  "./manifest.webmanifest",
  "./assets/sprites/garden-icon-180.png",
  "./assets/sprites/garden-icon-192.png",
  "./assets/sprites/garden-icon-512.png",
  "./assets/sprites/plant-sheet.png",
  "./assets/sprites/plot-bed-v2.png",
  "./assets/sprites/bird-perched.png",
  "./assets/sprites/wildflowers.png",
  "./assets/sprites/foliage-left.png",
  "./assets/sprites/foliage-right.png",
  "./assets/sprites/memory-garden-logo-v2.png",
  "./assets/sprites/garden-ground-v2.png",
  "./assets/sprites/memory-tree-v2.png",
  "./assets/sprites/tree-rings-v2.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => /^memory-garden-v\d+$/.test(key) && key !== CACHE_NAME).map((key) => caches.delete(key)),
        ),
      ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (!event.request.url.startsWith(self.registration.scope) || new URL(event.request.url).pathname.includes("/api/")) return;
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (
          response.ok &&
          new URL(event.request.url).origin === self.location.origin
        ) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(async () => (await caches.match(event.request)) || (event.request.mode === "navigate" ? caches.match("./index.html") : Response.error())),
  );
});
