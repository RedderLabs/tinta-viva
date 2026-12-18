// Permite cargar el código del servidor con `node --test` fuera de Next.js:
//  - "@/…" (alias de jsconfig.json) → apps/web/…
//  - "next/server" → "next/server.js" (el paquete no declara "exports")
//  - "server-only" → módulo vacío (en Next impide importar esto desde el navegador)
import { registerHooks } from "node:module";

const root = new URL("../", import.meta.url);

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "server-only") return { url: "data:text/javascript,", shortCircuit: true };
    if (specifier === "next/server") return next("next/server.js", context);
    if (specifier.startsWith("@/")) {
      const url = new URL(specifier.slice(2), root);
      if (!/\.[cm]?jsx?$/.test(url.pathname)) url.pathname += ".js";
      return { url: url.href, shortCircuit: true, format: "module" };
    }
    // Imports relativos sin extensión ("./neon"), como los resuelve Next.
    if (specifier.startsWith(".") && !/\.[a-z]+$/i.test(specifier))
      return next(`${specifier}.js`, context);
    return next(specifier, context);
  },
});
