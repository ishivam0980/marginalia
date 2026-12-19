const CACHE_VERSION = "igh-v2";
const SHELL_CACHE = `${CACHE_VERSION}-shell`;
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const PAGE_CACHE = `${CACHE_VERSION}-pages`;
const API_CACHE = `${CACHE_VERSION}-api`;
const OFFLINE_URL = "/offline";
let personalizedMode = false;

const PUBLIC_ROUTES = [
  "/",
  "/guides",
  "/cheatsheets",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      cache.addAll([
        OFFLINE_URL,
        "/icons/icon-192.png",
        "/icons/icon-512.png",
        "/icons/icon-maskable-512.png",
        "/icons/apple-touch-icon.png",
      ])
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key.startsWith("igh-") && !key.startsWith(CACHE_VERSION)).map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

function isStaticAsset(url) {
  return url.pathname.startsWith("/_next/static") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/brand/");
}

function isPublicReadingRoute(url) {
  return PUBLIC_ROUTES.includes(url.pathname) ||
    url.pathname.startsWith("/guides/") ||
    url.pathname.startsWith("/cheatsheets/");
}

function isPersonalRoute(url) {
  return ["/dashboard", "/review", "/practice", "/bookmarks", "/notes", "/plans", "/insights", "/stories", "/signin", "/admin"].some(
    (path) => url.pathname === path || url.pathname.startsWith(`${path}/`)
  );
}

function isExcluded(url) {
  return url.pathname.startsWith("/api/auth") ||
    url.pathname.startsWith("/api/me") ||
    url.pathname.startsWith("/api/admin") ||
    url.pathname.startsWith("/admin");
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (isExcluded(url)) return;
  if (isPersonalRoute(url)) {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_URL)));
    return;
  }
  if (isStaticAsset(url)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, response.clone()));
          }
          return response;
        });
      })
    );
    return;
  }
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(
      Promise.race([
        fetch(request),
        new Promise((resolve) => setTimeout(() => resolve(null), 1800)),
      ]).then((response) => {
        if (response?.ok) {
          if (!response.headers.get("cache-control")?.includes("no-store")) {
            caches.open(API_CACHE).then((cache) => cache.put(request, response.clone()));
          }
          return response;
        }
        return caches.match(request).then((cached) => cached || new Response(JSON.stringify({ error: { code: "OFFLINE", message: "Offline" } }), { status: 503, headers: { "Content-Type": "application/json" } }));
      }).catch(() => caches.match(request).then((cached) => cached || Response.redirect(OFFLINE_URL, 302)))
    );
    return;
  }
  if (isPublicReadingRoute(url)) {
    if (personalizedMode) {
      event.respondWith(
        fetch(request).catch(() => caches.match(request).then((cached) => cached || caches.match(OFFLINE_URL)))
      );
      return;
    }
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && !response.headers.get("cache-control")?.includes("no-store")) {
            caches.open(PAGE_CACHE).then((cache) => cache.put(request, response.clone()));
          }
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match(OFFLINE_URL)))
    );
  }
});

async function clearRuntimeCaches() {
  const keys = await caches.keys();
  await Promise.all(keys.filter((key) => key !== SHELL_CACHE).map((key) => caches.delete(key)));
}

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
  if (event.data?.type === "SET_USER_STATE") {
    personalizedMode = Boolean(event.data.signedIn);
  }
  if (event.data?.type === "CLEAR_USER_CACHES") {
    event.waitUntil(clearRuntimeCaches());
  }
  if (event.data?.type === "CACHE_GUIDE") {
    if (personalizedMode) {
      return;
    }
    event.waitUntil(
      caches.open(PAGE_CACHE).then(async (cache) => {
        const result = await fetch(`/guides/${event.data.slug}`);
        if (result.ok) await cache.put(`/guides/${event.data.slug}`, result.clone());
        for (const section of event.data.sections || []) {
          const page = await fetch(`/guides/${event.data.slug}/${section}`);
          if (page.ok) await cache.put(`/guides/${event.data.slug}/${section}`, page.clone());
        }
        for (const cheatsheet of event.data.cheatsheets || []) {
          const page = await fetch(`/guides/${event.data.slug}/cheatsheets/${cheatsheet}`);
          if (page.ok) await cache.put(`/guides/${event.data.slug}/cheatsheets/${cheatsheet}`, page.clone());
        }
      })
    );
  }
  if (event.data?.type === "REMOVE_GUIDE") {
    event.waitUntil(
      caches.open(PAGE_CACHE).then(async (cache) => {
        const requests = await cache.keys();
        await Promise.all(requests.filter((request) => {
          const pathname = new URL(request.url).pathname;
          return pathname === `/guides/${event.data.slug}` ||
            pathname.startsWith(`/guides/${event.data.slug}/`);
        }).map((request) => cache.delete(request)));
      })
    );
  }
  if (event.data?.type === "GET_OFFLINE_GUIDES") {
    event.waitUntil(
      caches.open(PAGE_CACHE).then(async (cache) => {
        const keys = await cache.keys();
        const guides = [...new Set(keys.map((request) => {
          const parts = new URL(request.url).pathname.split("/").filter(Boolean);
          return parts[0] === "guides" ? parts[1] : null;
        }).filter(Boolean))];
        event.source?.postMessage({ type: "OFFLINE_GUIDES", guides });
      })
    );
  }
});
