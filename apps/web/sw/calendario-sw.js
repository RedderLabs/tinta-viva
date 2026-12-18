// Service worker del calendario (scope /calendario). Se sirve desde la raíz porque la página
// vive en /calendario (sin barra final) y un SW en /calendario/ no podría controlarla.
// Plantilla: scripts/prepare-calendario.mjs la copia a public/calendario-sw.js y cambia
// __VERSION__ por un resumen de los archivos del calendario. Así cualquier cambio publica
// una caché nueva sin tocar nada a mano.
const CACHE = "tinta-viva-calendario-__VERSION__";
const PAGES = [
  "/calendario",
  "/calendario/agenda",
  "/calendario/ajustes",
  "/calendario/cuenta",
  "/calendario/privacidad",
];
const PRECACHE = [
  ...PAGES,
  "/calendario/app.css",
  "/calendario/data.js",
  "/calendario/festivos.js",
  "/calendario/agenda-lib.js",
  "/calendario/agenda.js",
  "/calendario/calendario.js",
  "/calendario/tour.js",
  "/calendario/stats.js",
  "/calendario/ajustes.js",
  "/calendario/cuenta.js",
  "/calendario/privacidad.js",
  "/calendario/a11y.js",
  "/calendario/db-worker.js",
  "/calendario/vendor/sqlite/sqlite3.mjs",
  "/calendario/vendor/sqlite/sqlite3-core.mjs",
  "/calendario/vendor/sqlite/sqlite3.wasm",
  "/calendario/vendor/fonts/fonts.css",
  "/calendario/vendor/fonts/dm-sans-400.woff2",
  "/calendario/vendor/fonts/dm-sans-500.woff2",
  "/calendario/vendor/fonts/dm-sans-600.woff2",
  "/calendario/vendor/fonts/dm-sans-700.woff2",
  "/calendario/vendor/fonts/familjen-grotesk-400.woff2",
  "/calendario/vendor/fonts/familjen-grotesk-500.woff2",
  "/calendario/vendor/fonts/familjen-grotesk-600.woff2",
  "/calendario/vendor/fonts/familjen-grotesk-700.woff2",
  "/calendario/manifest.webmanifest",
  "/calendario/icon-512.png",
  "/favicon.svg",
];
// Con mala cobertura, pasado este tiempo se usa la copia guardada (si la hay).
// La respuesta de la red, si llega después, se guarda para la próxima vez.
const NETWORK_TIMEOUT = 3000;

self.addEventListener("install", (event) => {
  // "reload" evita guardar como nueva una copia antigua de la caché HTTP del navegador.
  const fresh = PRECACHE.map((url) => new Request(url, { cache: "reload" }));
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(fresh))
      .then(() => self.skipWaiting()),
  );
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
  if (res.ok) {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(key, copy));
  }
  return res;
};

/** Red primero, con tiempo máximo: si la red tarda o falla, `cached()` (si devuelve algo). */
function networkFirst(event, network, cached) {
  // La respuesta tardía se sigue guardando aunque ya se haya servido la copia.
  event.waitUntil(network.catch(() => {}));
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (res) => {
      if (!settled) ((settled = true), resolve(res));
    };
    const timer = setTimeout(() => cached().then((hit) => hit && finish(hit)), NETWORK_TIMEOUT);
    network.then(
      (res) => (clearTimeout(timer), finish(res)),
      (err) => {
        clearTimeout(timer);
        cached().then((hit) => (hit ? finish(hit) : settled || ((settled = true), reject(err))));
      },
    );
  });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.startsWith("/api/")) return; // datos: siempre a la red

  // Páginas: red primero (para recibir actualizaciones) y caché si no hay conexión o tarda.
  if (request.mode === "navigate") {
    const key = PAGES.includes(url.pathname) ? url.pathname : "/calendario";
    const cached = () => caches.match(key).then((hit) => hit || caches.match("/calendario"));
    event.respondWith(
      networkFirst(
        event,
        fetch(request).then((res) => put(key, res)),
        cached,
      ),
    );
    return;
  }

  // Código y estilos: red primero, para que coincidan con la página recién publicada.
  if (/^\/calendario\/[^/]+\.(js|css)$/.test(url.pathname)) {
    const network = fetch(request, { cache: "no-cache" }).then((res) =>
      res.ok ? put(request, res) : caches.match(request).then((hit) => hit || res),
    );
    event.respondWith(networkFirst(event, network, () => caches.match(request)));
    return;
  }

  // Resto (SQLite, tipografías, iconos): se sirve de caché y se actualiza en segundo plano.
  if (url.pathname.startsWith("/calendario/") || url.pathname === "/favicon.svg") {
    event.respondWith(
      caches.match(request).then((hit) => {
        const fresh = fetch(request)
          .then((res) => put(request, res))
          .catch(() => hit || Response.error());
        return hit || fresh;
      }),
    );
  }
});
