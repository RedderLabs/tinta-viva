# Tinta Viva: landing + calendario (Next.js) en un monorepo pnpm.
# Coolify: build pack "Dockerfile", puerto 3000, variable DATABASE_URL (Neon) solo en ejecución.
# Health check recomendado en Coolify: GET /api/health (200 si la base de datos responde).
FROM node:24-alpine AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH NEXT_TELEMETRY_DISABLED=1
RUN corepack enable
WORKDIR /app

FROM base AS build
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/web/package.json apps/web/
COPY packages/ink/package.json packages/ink/
COPY packages/tokens/package.json packages/tokens/
RUN pnpm install --frozen-lockfile
COPY . .
# Salida "standalone": solo los archivos que necesita el servidor (sin node_modules completos).
RUN NEXT_OUTPUT=standalone pnpm build

FROM node:24-alpine AS run
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=build --chown=node:node /app/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=node:node /app/apps/web/public ./apps/web/public
USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
