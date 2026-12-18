import { ready, sql } from "@/lib/neon";
import { clientIp, error, json, rateLimited, sameOrigin } from "@/lib/session";

// Contadores públicos y anónimos. Cada navegador suma una sola vez (lo recuerda él mismo
// en localStorage); aquí no se guarda ni IP ni identificador, solo el total.
const METRICS = ["users", "installs"];
const TTL = 5 * 60 * 1000;

async function totals() {
  const cache = globalThis.__tintaVivaStats;
  if (cache && Date.now() - cache.at < TTL) return cache.data;
  await ready();
  const rows = await sql`SELECT metric, value FROM tv_stats`;
  const data = Object.fromEntries(METRICS.map((m) => [m, 0]));
  for (const r of rows) if (r.metric in data) data[r.metric] = Number(r.value);
  globalThis.__tintaVivaStats = { at: Date.now(), data };
  return data;
}

/** Totales (con caché de 5 minutos en el servidor y en el navegador). */
export async function GET() {
  try {
    return json(await totals(), { headers: { "Cache-Control": "public, max-age=300" } });
  } catch {
    return error(503, "Estadísticas no disponibles");
  }
}

/** Suma 1 a una métrica: { metric: "users" | "installs" }. */
export async function POST(request) {
  if (!sameOrigin(request)) return error(403, "Origen no permitido");
  const body = await request.json().catch(() => null);
  const metric = body?.metric;
  if (!METRICS.includes(metric)) return error(400, "Métrica desconocida");
  // Un navegador real suma como mucho una vez por métrica: esto solo frena a quien lo fuerce.
  if (await rateLimited(`stat:${metric}:${clientIp(request)}`, 5, 24 * 60 * 60 * 1000))
    return json({ ok: true, counted: false });
  await ready();
  await sql`UPDATE tv_stats SET value = value + 1 WHERE metric = ${metric}`;
  return json({ ok: true, counted: true });
}
