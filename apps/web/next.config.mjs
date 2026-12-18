import { fileURLToPath } from "node:url";

const dev = process.env.NODE_ENV !== "production";
const root = fileURLToPath(new URL("../..", import.meta.url)); // raíz del monorepo

/** Content-Security-Policy a partir de un objeto { directiva: [fuentes] }. */
const csp = (rules) =>
  Object.entries(rules)
    .map(([k, v]) => [k, ...v].join(" "))
    .join("; ");

const BASE = {
  "default-src": ["'self'"],
  "base-uri": ["'self'"],
  "form-action": ["'self'"],
  "frame-ancestors": ["'none'"],
  "object-src": ["'none'"],
  "img-src": ["'self'", "data:", "blob:"],
  "font-src": ["'self'"],
  "connect-src": ["'self'"],
  "manifest-src": ["'self'"],
  "worker-src": ["'self'"],
};

// Landing (Next.js): React mete scripts y estilos en línea al renderizar en el servidor.
const SITE_CSP = csp({
  ...BASE,
  "script-src": ["'self'", "'unsafe-inline'", ...(dev ? ["'unsafe-eval'"] : [])],
  "style-src": ["'self'", "'unsafe-inline'"],
  "connect-src": ["'self'", ...(dev ? ["ws:"] : [])],
});

// Calendario (HTML estático, sin código en línea): política estricta.
// 'wasm-unsafe-eval' hace falta para compilar SQLite WASM; data: para migrar fotos antiguas.
const CALENDAR_CSP = csp({
  ...BASE,
  "script-src": ["'self'", "'wasm-unsafe-eval'"],
  "style-src": ["'self'"],
  "connect-src": ["'self'", "data:"],
});

const COMMON = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // HSTS solo en producción (en localhost rompería http://).
  ...(dev
    ? []
    : [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]),
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@tinta-viva/ink", "@tinta-viva/tokens"],
  turbopack: { root },
  outputFileTracingRoot: root,
  // En Docker (NEXT_OUTPUT=standalone) solo se copian los archivos que usa el servidor.
  // En local no hace falta, y en Windows los enlaces simbólicos pueden pedir permisos.
  ...(process.env.NEXT_OUTPUT === "standalone" ? { output: "standalone" } : {}),
  poweredByHeader: false,
  async rewrites() {
    // El calendario (PWA) son páginas HTML estáticas en public/calendario/.
    return [
      { source: "/calendario", destination: "/calendario/index.html" },
      { source: "/calendario/ajustes", destination: "/calendario/ajustes.html" },
      { source: "/calendario/cuenta", destination: "/calendario/cuenta.html" },
      { source: "/calendario/privacidad", destination: "/calendario/privacidad.html" },
      { source: "/calendario/agenda", destination: "/calendario/agenda.html" },
    ];
  },
  async headers() {
    // Si dos reglas ponen la misma cabecera, gana la última: el calendario va después.
    return [
      {
        source: "/:path*",
        headers: [...COMMON, { key: "Content-Security-Policy", value: SITE_CSP }],
      },
      {
        source: "/calendario",
        headers: [{ key: "Content-Security-Policy", value: CALENDAR_CSP }],
      },
      {
        source: "/calendario/:path*",
        headers: [{ key: "Content-Security-Policy", value: CALENDAR_CSP }],
      },
      {
        source: "/calendario-sw.js",
        headers: [
          { key: "Content-Security-Policy", value: CALENDAR_CSP },
          // Que el navegador compruebe siempre si hay una versión nueva del service worker.
          { key: "Cache-Control", value: "no-cache" },
        ],
      },
    ];
  },
};

export default nextConfig;
