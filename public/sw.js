const CACHE = "drivemetric-shell-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  // Never cache auth, API, billing, or live app data. DriveMetric should always
  // prefer current server state; this service worker exists for installability
  // and safe shell fallback only.
  const url = new URL(request.url);
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.includes("checkout") ||
    url.hostname !== self.location.hostname
  ) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => caches.match("/"))
    );
  }
});
