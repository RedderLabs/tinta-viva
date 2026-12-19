# Tinta Viva

Calendario de bolsillo con tinta hidrocrómica simulada. Monorepo con pnpm workspaces y Next.js.

```
apps/
  web/                           App Next.js (puerto 3000)
    app/page.jsx                 Landing  →  /
    components/InkDemo.jsx       Demo interactiva de la tinta
    public/calendario/           Calendario completo  →  /calendario  (HTML autónomo, instalable)
    sw/calendario-sw.js          Service worker del calendario (plantilla; se genera en public/)
    scripts/prepare-calendario.mjs  Copia SQLite WASM y tipografías y genera el service worker
    test/                        Pruebas (node --test)
packages/
  ink/       @tinta-viva/ink — motor de la máscara de tinta (canvas)
  tokens/    @tinta-viva/tokens — colores y tipografías de marca
```

## Uso

```sh
pnpm install
pnpm dev      # http://localhost:3000  → landing;  /calendario → calendario completo
pnpm build    # build de producción
pnpm start    # sirve la build en http://localhost:3000
pnpm test     # pruebas unitarias
pnpm test:e2e # actualización del calendario en Chromium (la primera vez: pnpm --filter @tinta-viva/web exec playwright-core install chromium-headless-shell)
```

`/calendario` se resuelve con un rewrite en `apps/web/next.config.mjs` hacia
`public/calendario/index.html`.

## Instalar el calendario (PWA)

Abre `/calendario` y usa «Instalar app» del navegador (Chrome/Edge: icono en la barra de
direcciones; Android: menú → Instalar; iOS Safari: Compartir → Añadir a pantalla de inicio).
Funciona sin conexión: guarda los datos en el propio dispositivo (SQLite WASM en OPFS) y los
sincroniza con Neon cuando hay red.
La instalación requiere HTTPS en producción (en `localhost` funciona sin él).

La versión de caché del service worker se calcula sola en cada `pnpm dev` / `pnpm build` a partir
del contenido de `public/calendario/`: no hay que subirla a mano. Edita `sw/calendario-sw.js`,
no `public/calendario-sw.js` (es generado y no está en git).

## Despliegue

- **Coolify**, build pack «Dockerfile» (raíz del repo), puerto 3000. La imagen usa la salida
  `standalone` de Next (`NEXT_OUTPUT=standalone`).
- **Dominio:** https://calendario.redderlabs.com, detrás de Cloudflare.
- **Publicación automática:** cada push a `main` avisa a Coolify con un webhook del repositorio
  (GitHub → Settings → Webhooks). Llega por un Cloudflare Tunnel que solo deja pasar la ruta del
  webhook, no el panel. El secreto es el de Coolify → `tinta-viva` → Webhooks → GitHub.
- **Variables (ejecución):** `DATABASE_URL` (Neon). Opcionales: `SITE_URL` (URL canónica, sitemap),
  `RATE_LIMIT_SECRET` (clave del HMAC del límite de intentos; si falta se usa `DATABASE_URL`),
  `SOURCE_COMMIT` (aparece en `/api/health`). El build no necesita ninguna.
- **Health check (Coolify):** `GET /api/live` en `127.0.0.1:3000` → 200 si el servidor está en marcha.
- **Vigilancia:** `GET /api/health` → 200 si también responde la base de datos, 503 si no.
- **CI:** `.github/workflows/ci.yml` instala, pasa las pruebas y compila en cada push.
- **Volver atrás:** `git revert` del commit y push (o, en Coolify, volver a desplegar un commit
  anterior). Los cambios de esquema de `lib/neon.js` solo añaden tablas y columnas, así que una
  versión anterior sigue funcionando con la base de datos nueva.
