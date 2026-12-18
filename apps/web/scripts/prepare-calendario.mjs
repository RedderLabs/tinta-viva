// Prepara public/ para el calendario antes de `next dev` y `next build`:
//  1. SQLite WASM → public/calendario/vendor/sqlite/ (el navegador lo carga en su Web Worker).
//  2. Tipografías (DM Sans y Familjen Grotesk) → public/calendario/vendor/fonts/: funcionan sin
//     conexión desde la primera visita y no se pide nada a Google.
//  3. Service worker: sw/calendario-sw.js → public/calendario-sw.js con la versión de caché
//     calculada a partir del contenido de los archivos del calendario.
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL("..", import.meta.url));
const pub = path.join(root, "public");
const vendor = path.join(pub, "calendario", "vendor");
const pkgDir = (name) => path.dirname(require.resolve(`${name}/package.json`));

// 1. SQLite WASM
const sqliteDist = path.join(pkgDir("@sqlite.org/sqlite-wasm"), "dist");
const sqliteOut = path.join(vendor, "sqlite");
rmSync(sqliteOut, { recursive: true, force: true });
mkdirSync(sqliteOut, { recursive: true });
const bundle = readdirSync(sqliteDist).find((f) => /^sqlite3-bundler-friendly.*\.mjs$/.test(f));
if (!bundle) throw new Error("No se encontró sqlite3-bundler-friendly*.mjs en " + sqliteDist);
for (const f of ["sqlite3.wasm", "sqlite3-opfs-async-proxy.js", "LICENSE.md"])
  cpSync(path.join(sqliteDist, f), path.join(sqliteOut, f));
// Nombres fijos (sin hash) para que el service worker los pueda guardar para uso sin conexión.
cpSync(path.join(sqliteDist, bundle), path.join(sqliteOut, "sqlite3-core.mjs"));
writeFileSync(
  path.join(sqliteOut, "sqlite3.mjs"),
  `export { t as default } from "./sqlite3-core.mjs";\n`,
);

// 2. Tipografías (subconjunto latino: incluye tildes, ñ, ¿ y ¡)
const FONTS = [
  { pkg: "@fontsource/dm-sans", file: "dm-sans", family: "DM Sans" },
  { pkg: "@fontsource/familjen-grotesk", file: "familjen-grotesk", family: "Familjen Grotesk" },
];
const WEIGHTS = [400, 500, 600, 700];
const fontsOut = path.join(vendor, "fonts");
rmSync(fontsOut, { recursive: true, force: true });
mkdirSync(fontsOut, { recursive: true });
let css = "/* Generado por scripts/prepare-calendario.mjs (licencia SIL OFL 1.1). */\n";
for (const { pkg, file, family } of FONTS) {
  const dir = pkgDir(pkg);
  for (const weight of WEIGHTS) {
    const name = `${file}-${weight}.woff2`;
    cpSync(
      path.join(dir, "files", `${file}-latin-${weight}-normal.woff2`),
      path.join(fontsOut, name),
    );
    css += `@font-face{font-family:"${family}";font-style:normal;font-weight:${weight};font-display:swap;src:url(./${name}) format("woff2")}\n`;
  }
  cpSync(path.join(dir, "LICENSE"), path.join(fontsOut, `LICENSE-${file}.txt`));
}
writeFileSync(path.join(fontsOut, "fonts.css"), css);

// 3. Service worker con versión automática
const template = readFileSync(path.join(root, "sw", "calendario-sw.js"), "utf8");
const hash = createHash("sha256").update(template);
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true })
    .flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]))
    .sort();
for (const file of [...walk(path.join(pub, "calendario")), path.join(pub, "favicon.svg")]) {
  hash.update(path.relative(pub, file).replaceAll("\\", "/"));
  hash.update(readFileSync(file));
}
const version = hash.digest("hex").slice(0, 12);
writeFileSync(
  path.join(pub, "calendario-sw.js"),
  "// Generado por scripts/prepare-calendario.mjs a partir de sw/calendario-sw.js: no editar.\n" +
    template.replace(/(const CACHE = "[^"]*)__VERSION__"/, `$1${version}"`),
);
console.log(`Calendario preparado: SQLite, tipografías y service worker (caché ${version}).`);
