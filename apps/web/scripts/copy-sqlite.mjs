// Copia SQLite WASM a public/ para que el navegador lo cargue en su Web Worker.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const dist = path.dirname(require.resolve("@sqlite.org/sqlite-wasm/package.json")) + "/dist";
const out = new URL("../public/calendario/vendor/sqlite/", import.meta.url);

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const bundle = readdirSync(dist).find((f) => /^sqlite3-bundler-friendly.*\.mjs$/.test(f));
if (!bundle) throw new Error("No se encontró sqlite3-bundler-friendly*.mjs en " + dist);
for (const f of ["sqlite3.wasm", "sqlite3-opfs-async-proxy.js", "LICENSE.md"])
  cpSync(path.join(dist, f), new URL(f, out));
// Nombres fijos (sin hash) para que el service worker los pueda guardar para uso sin conexión.
cpSync(path.join(dist, bundle), new URL("sqlite3-core.mjs", out));
writeFileSync(new URL("sqlite3.mjs", out), `export { t as default } from "./sqlite3-core.mjs";\n`);
console.log("SQLite WASM copiado a public/calendario/vendor/sqlite/");
