/* PokéForge AI — service worker mínimo para instalación PWA y modo sin conexión. */
const VERSION = "pf-v1";
const STATIC_CACHE = `${VERSION}-static`;
const RUNTIME_CACHE = `${VERSION}-runtime`;

const PRECACHE = [
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
  "/icons/apple-touch-icon.png",
];

const OFFLINE_HTML = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>PokéForge — Sin conexión</title>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#060812;color:#e2e8f0;font-family:system-ui,sans-serif;text-align:center;padding:24px}
main{max-width:26rem}h1{font-size:1.6rem;margin:0 0 .5rem}p{color:#94a3b8;font-size:.95rem;line-height:1.5;margin:.35rem 0}
a{display:inline-block;margin-top:1.2rem;padding:.65rem 1rem;border-radius:.8rem;background:linear-gradient(120deg,#fcd34d,#fb7185);color:#0b1120;font-weight:700;text-decoration:none}</style>
</head><body><main>
<h1>Sin conexión · You're offline</h1>
<p>No hemos podido cargar la página. Vuelve a intentarlo cuando recuperes la señal.</p>
<p>We couldn't load this page. Try again once you're back online.</p>
<a href="/">Reintentar · Retry</a>
</main></body></html>`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => Promise.all(PRECACHE.map((url) => cache.add(url).catch(() => undefined))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

function isStaticAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/showcase/")
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Las APIs nunca se cachean: sobre, misiones, edición y generación van siempre a la red.
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const forRequest = response.clone();
            caches
              .open(RUNTIME_CACHE)
              .then((cache) => cache.put(request, forRequest))
              .catch(() => undefined);
          }
          return response;
        })
        .catch(async () => {
          const cached = (await caches.match(request)) || (await caches.match("/"));
          if (cached) return cached;
          return new Response(OFFLINE_HTML, {
            status: 503,
            headers: { "Content-Type": "text/html; charset=utf-8" },
          });
        }),
    );
    return;
  }

  if (isStaticAsset(url)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches
              .open(RUNTIME_CACHE)
              .then((cache) => cache.put(request, copy))
              .catch(() => undefined);
          }
          return response;
        });
      }),
    );
  }
});
