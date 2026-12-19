// Servidor mínimo para las pruebas de actualización: sirve public/ con las rutas y cabeceras
// de next.config.mjs y permite «publicar» otra versión sin recompilar.
//  - Cada versión cambia el HTML, calendario.js y la caché del service worker.
//  - La versión "v27" usa el service worker de entonces y su forma de registrarlo.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import nextConfig from "../next.config.mjs";

const pub = fileURLToPath(new URL("../public/", import.meta.url));
const swV27 = new URL("./fixtures/calendario-sw-v27.js", import.meta.url);
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".wasm": "application/wasm",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
};

// Así registraba data.js el service worker hasta v27: sin recarga ni aviso.
const REGISTER_V27 = `export function registerServiceWorker() {
  if ("serviceWorker" in navigator)
    addEventListener("load", () =>
      navigator.serviceWorker
        .register("/calendario-sw.js", { scope: "/calendario" })
        .catch(() => {}),
    );
}
`;

/** Cambia un texto y falla si ya no existe, para que la prueba no pase sin probar nada. */
function swap(source, pattern, replacement) {
  if (!pattern.test(source)) throw new Error(`No se encontró ${pattern}: actualiza e2e/server.mjs`);
  return source.replace(pattern, () => replacement);
}

async function load(pathname, version) {
  if (pathname === "/calendario-sw.js") {
    if (version === "v27") return readFile(swV27);
    const sw = await readFile(path.join(pub, pathname), "utf8");
    return swap(sw, /const CACHE = "[^"]*"/, `const CACHE = "tinta-viva-calendario-${version}"`);
  }
  const file = path.join(pub, pathname);
  if (!file.startsWith(pub)) throw new Error("Ruta fuera de public/");
  const body = await readFile(file);
  if (pathname === "/calendario/index.html")
    return swap(body.toString(), /<html lang="es">/, `<html lang="es" data-html="${version}">`);
  if (pathname === "/calendario/calendario.js")
    return `${body}\ndocument.documentElement.dataset.code = "${version}";\n`;
  if (pathname === "/calendario/data.js" && version === "v27")
    return swap(
      body.toString(),
      /export function registerServiceWorker\(\) \{[\s\S]*?\n\}\n/,
      REGISTER_V27,
    );
  return body;
}

export async function startServer(version) {
  const rewrites = new Map((await nextConfig.rewrites()).map((r) => [r.source, r.destination]));
  const rules = await nextConfig.headers();
  const site = { version, down: false };

  const server = createServer(async (req, res) => {
    if (site.down) return req.socket.destroy(); // sin conexión
    const { pathname } = new URL(req.url, "http://localhost");
    for (const { source, headers } of rules) {
      const prefix = source.endsWith("/:path*") ? source.slice(0, -"/:path*".length) : null;
      if (pathname === source || (prefix !== null && pathname.startsWith(`${prefix}/`)))
        for (const { key, value } of headers) res.setHeader(key, value);
    }
    // Sin base de datos: el calendario guarda en el dispositivo.
    if (pathname.startsWith("/api/")) {
      res.writeHead(503, { "Content-Type": "application/json" });
      return res.end('{"error":"sin base de datos"}');
    }
    try {
      const target = rewrites.get(pathname) ?? pathname;
      const body = await load(target, site.version);
      if (!res.hasHeader("Cache-Control")) res.setHeader("Cache-Control", "public, max-age=0");
      res.writeHead(200, { "Content-Type": TYPES[path.extname(target)] ?? "text/plain" });
      res.end(body);
    } catch (err) {
      if (err.code !== "ENOENT") console.error(err);
      res.writeHead(err.code === "ENOENT" ? 404 : 500).end();
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

  return {
    url: `http://localhost:${server.address().port}/calendario`,
    publish: (next) => (site.version = next),
    disconnect() {
      site.down = true;
      server.closeAllConnections();
    },
    close() {
      server.closeAllConnections();
      return new Promise((resolve) => server.close(resolve));
    },
  };
}
