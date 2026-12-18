// Service worker del calendario (scope /calendario). Está en la raíz porque la página
// vive en /calendario (sin barra final) y un SW en /calendario/ no podría controlarla.
const CACHE = "tinta-viva-calendario-v29";
const PAGES = ["/calendario", "/calendario/ajustes", "/calendario/cuenta"];
const PRECACHE = [
  ...PAGES,
  "/calendario/app.css",
  "/calendario/data.js",
  "/calendario/calendario.js",
  "/calendario/tour.js",
  "/calendario/stats.js",
  "/calendario/ajustes.js",
  "/calendario/cuenta.js",
  "/calendario/a11y.js",
  "/calendario/db-worker.js",
  "/calendario/vendor/sqlite/sqlite3.mjs",
  "/calendario/vendor/sqlite/sqlite3-core.mjs",
  "/calendario/vendor/sqlite/sqlite3.wasm",
  "/calendario/manifest.webmanifest",
  "/calendario/icon-512.png",
  "/favicon.svg",
];
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", (event) => {
  // "reload" evita guardar como nueva una copia antigua de la caché HTTP del navegador.
  const fresh = PRECACHE.map((url) => new Request(url, { cache: "reload" }));
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(fresh)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const put = (key, res) => {
  if (res.ok || res.type === "opaque") {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(key, copy));
  }
  return res;
};

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin === location.origin && url.pathname.startsWith("/api/")) return; // datos: siempre a la red

  // Páginas: red primero (para recibir actualizaciones) y caché si no hay conexión.
  if (request.mode === "navigate") {
    const key = PAGES.includes(url.pathname) ? url.pathname : "/calendario";
    event.respondWith(
      fetch(request)
        .then((res) => put(key, res))
        .catch(() => caches.match(key).then((hit) => hit || caches.match("/calendario"))),
    );
    return;
  }

  // Tipografías: caché primero.
  if (FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(caches.match(request).then((hit) => hit || fetch(request).then((res) => put(request, res))));
    return;
  }

  // Código y estilos: red primero, para que coincidan con la página recién publicada.
  if (url.origin === location.origin && /^\/calendario\/[^/]+\.(js|css)$/.test(url.pathname)) {
    event.respondWith(
      fetch(request, { cache: "no-cache" })
        .then((res) => (res.ok ? put(request, res) : caches.match(request).then((hit) => hit || res)))
        .catch(() => caches.match(request).then((hit) => hit || Response.error())),
    );
    return;
  }

  // Resto (SQLite, iconos): se sirve de caché y se actualiza en segundo plano.
  if (url.origin === location.origin && (url.pathname.startsWith("/calendario/") || url.pathname === "/favicon.svg")) {
    event.respondWith(
      caches.match(request).then((hit) => {
        const fresh = fetch(request)
          .then((res) => put(request, res))
          .catch(() => hit);
        return hit || fresh;
      }),
    );
  }
});
