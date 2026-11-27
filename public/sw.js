// ============================================================
// OqyLab service worker (W7) — offline-first for rural schools.
//   • cache-first for immutable /_next/static/* (hashed chunks,
//     fonts bundled by @fontsource)
//   • network-first with a 3-SECOND TIMEOUT RACE for navigations
//     («в горах запрос может зависнуть» — village internet)
//   • never caches /api/* (the client buckets class packs into
//     the dedicated oqylab-packs-v1 Cache Storage itself)
//   • dedicated shell cache bucket; skipWaiting + clientsClaim
//   • version.json is EXCLUDED from the cache so hosting is
//     verifiable offline-vs-deployed
// SHELL_VERSION = SHA-256 of the precached public files + app
// version, written by scripts/bump-sw.ts; scripts/check-sw.ts
// fails the build/deploy when stale.
// ============================================================

const SHELL_VERSION = "oqylab-shell-e7618b98f8a5";
// oqylab-packs-v1 — the client-side content bucket (ReadingTab
// writes class packs there); it SURVIVES shell updates because
// the activate handler only drops oqylab-shell-* buckets.
const PRECACHE = ["/", "/manifest.webmanifest", "/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_VERSION);
      await cache.addAll(PRECACHE).catch(() => {});
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // drop old shell buckets; keep the packs bucket (survives updates)
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((n) => n.startsWith("oqylab-shell-") && n !== SHELL_VERSION)
          .map((n) => caches.delete(n))
      );
      await self.clients.claim();
    })()
  );
});

function timeoutRace(request, ms) {
  return Promise.race([
    fetch(request),
    new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms)),
  ]);
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return; // never cache API
  if (url.pathname === "/version.json") return; // verifiable hosting stamp
  if (event.request.method !== "GET") return;

  // immutable build assets → cache-first
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(SHELL_VERSION);
        const hit = await cache.match(event.request);
        if (hit) return hit;
        const res = await fetch(event.request);
        if (res.ok) cache.put(event.request, res.clone());
        return res;
      })()
    );
    return;
  }

  // navigations → network-first with a 3s timeout race, cache fallback
  if (event.request.mode === "navigate" || url.pathname === "/") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(SHELL_VERSION);
        try {
          const res = await timeoutRace(event.request, 3000);
          if (res.ok) cache.put("/", res.clone());
          return res;
        } catch {
          const hit = await cache.match("/") || await cache.match(event.request);
          if (hit) return hit;
          return new Response("offline", { status: 503, headers: { "Content-Type": "text/plain" } });
        }
      })()
    );
    return;
  }

  // other same-origin assets (icon, manifest…) → stale-while-revalidate
  event.respondWith(
    (async () => {
      const cache = await caches.open(SHELL_VERSION);
      const hit = await cache.match(event.request);
      const network = fetch(event.request)
        .then((res) => {
          if (res.ok) cache.put(event.request, res.clone());
          return res;
        })
        .catch(() => hit);
      return hit || network;
    })()
  );
});
