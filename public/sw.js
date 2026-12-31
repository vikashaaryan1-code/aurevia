// AUREVIA HEALTH v7.0 — Safe Offline-First Service Worker (Public Shell Only)
const CACHE_NAME = "aurevia-ai-os-v7.2";
const STATIC_ASSETS = [
  "/",
  "/offline.html",
  "/manifest.webmanifest",
  "/medicines",
  "/services",
  "/templates",
  "/brand-studio",
  "/about",
  "/privacy",
  "/terms",
  "/images/hero-pharmacy-banner.jpg",
  "/images/banner-otc-wellness.jpg",
  "/images/banner-diagnostics.jpg",
  "/images/banner-ayurveda.jpg",
  "/images/banner-delivery.jpg",
  "/images/banner-cold-chain.jpg",
  "/images/cat-derma.jpg",
  "/images/cat-tablets.jpg",
];

// Never cache authenticated, clinical, financial, or private portals on shared devices
const PRIVATE_PREFIXES = [
  "/app",
  "/platform",
  "/compliance",
  "/audit",
  "/account",
  "/orders",
  "/prescription",
  "/rider",
  "/franchise",
  "/hq",
  "/robotics",
  "/clinic",
  "/hospital",
  "/doctor",
  "/lab",
  "/pharmacy-pro",
  "/darkstore",
  "/api/v1/auth",
  "/api/v1/audit",
  "/api/v1/prescriptions",
  "/api/v1/orders",
  "/api/v1/crm",
  "/api/v1/workforce",
  "/api/v1/franchise",
  "/api/v1/platform",
  "/api/v1/robotics",
  "/api/v1/clinic",
  "/api/v1/hospital",
  "/api/v1/pharmacy-ops",
];

function isCacheableResponse(res) {
  if (!res || !res.ok || res.status !== 200) return false;
  const cc = (res.headers.get("cache-control") || "").toLowerCase();
  return !cc.includes("no-store") && !cc.includes("private");
}

function isPrivatePath(pathname) {
  return PRIVATE_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix + "/"));
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (isPrivatePath(url.pathname)) {
    return;
  }

  if (url.pathname.startsWith("/api/v1/storefront/")) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (isCacheableResponse(res)) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(req);
          if (cached) return cached;
          return new Response(
            JSON.stringify({ ok: false, code: "OFFLINE", message: "You are offline and no cached storefront snapshot is available." }),
            { status: 503, headers: { "Content-Type": "application/json" } }
          );
        })
    );
    return;
  }

  if (url.pathname.startsWith("/images/") || url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (isCacheableResponse(res)) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return res;
        });
      })
    );
    return;
  }

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (isCacheableResponse(res)) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return res;
        })
        .catch(() => caches.match(req).then((c) => c || caches.match("/offline.html")))
    );
  }
});
