# Tinta Viva

Calendario de bolsillo con tinta hidrocrómica simulada. Monorepo con pnpm workspaces y Next.js.

```
apps/
  web/                           App Next.js (puerto 3000)
    app/page.jsx                 Landing  →  /
    components/InkDemo.jsx       Demo interactiva de la tinta
    public/calendario/           Calendario completo  →  /calendario  (HTML autónomo, instalable)
    public/calendario-sw.js      Service worker del calendario (offline)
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
```

`/calendario` se resuelve con un rewrite en `apps/web/next.config.mjs` hacia
`public/calendario/index.html`.

## Instalar el calendario (PWA)

Abre `/calendario` y usa «Instalar app» del navegador (Chrome/Edge: icono en la barra de
direcciones; Android: menú → Instalar; iOS Safari: Compartir → Añadir a pantalla de inicio).
Funciona sin conexión y guarda los datos en el propio dispositivo (localStorage).
La instalación requiere HTTPS en producción (en `localhost` funciona sin él).

Al cambiar el calendario, sube la versión de `CACHE` en `calendario-sw.js` para forzar la actualización.
