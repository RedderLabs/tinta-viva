import { ready, sql } from "@/lib/neon";
import { parseEntry } from "@/lib/entries";
import { currentUser, error, json, sameOrigin } from "@/lib/session";

export const dynamic = "force-dynamic";

const MAX_BATCH = 100;
const MAX_ENTRIES = 5000; // notas vivas por usuario

const toEntry = (r) => ({
  id: r.id,
  day: r.day,
  time: r.time,
  text: r.text,
  category: r.category,
  repeat: r.repeat,
  done: !!r.done,
  deleted: r.deleted,
  updatedAt: Number(r.updated_at),
});

// Margen del cursor: una nota guardada justo mientras se leía no se pierde (se repite, sin efecto).
const CURSOR_OVERLAP = 60 * 1000;

/** Notas del usuario (también las borradas, para propagar el borrado).
 *  Con ?since=<cursor> solo las recibidas después; la respuesta trae el cursor siguiente. */
export async function GET(request) {
  const user = await currentUser(request);
  if (!user) return error(401, "Sin sesión");
  const since = Math.max(0, Number(request.nextUrl.searchParams.get("since")) || 0);
  const now = Date.now();
  await ready();
  const rows = await sql`
    SELECT id, to_char(day, 'YYYY-MM-DD') AS day, time, text, category, repeat, done, deleted, updated_at
    FROM tv_entries WHERE user_id = ${user.id} AND synced_at >= ${since}`;
  return json(
    { entries: rows.map(toEntry), cursor: now - CURSOR_OVERLAP },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** Sube cambios: { entries: [{ id, day, time, text, category, repeat, done, deleted, updatedAt }] }. Gana el más reciente. */
export async function POST(request) {
  if (!sameOrigin(request)) return error(403, "Origen no permitido");
  const user = await currentUser(request);
  if (!user) return error(401, "Sin sesión");
  const body = await request.json().catch(() => null);
  const list = body?.entries;
  if (!Array.isArray(list) || list.length > MAX_BATCH)
    return error(400, "Lista de notas no válida");
  const entries = list.map(parseEntry);
  if (entries.some((e) => !e)) return error(400, "Nota no válida");
  await ready();
  const [{ n }] =
    await sql`SELECT count(*)::int AS n FROM tv_entries WHERE user_id = ${user.id} AND NOT deleted`;
  if (n + entries.filter((e) => !e.deleted).length > MAX_ENTRIES)
    return error(413, "Has llegado al máximo de notas. Borra alguna para añadir más.");
  // Una sola consulta para todo el envío. Si una nota viene repetida, vale la más reciente
  // (ON CONFLICT no puede tocar la misma fila dos veces en una consulta).
  const latest = new Map();
  for (const e of entries)
    if (!latest.has(e.id) || e.updatedAt > latest.get(e.id).updatedAt) latest.set(e.id, e);
  const rows = [...latest.values()];
  if (rows.length) {
    const col = (k) => rows.map((e) => e[k]);
    await sql`
      INSERT INTO tv_entries (user_id, id, day, time, text, category, repeat, done, deleted, updated_at, synced_at)
      SELECT ${user.id}::uuid, u.id, u.day, u.time, u.text, u.category, u.repeat, u.done, u.deleted, u.updated_at,
             ${Date.now()}
      FROM unnest(${col("id")}::uuid[], ${col("day")}::date[], ${col("time")}::text[], ${col("text")}::text[],
                  ${col("category")}::text[], ${col("repeat")}::text[], ${col("done")}::boolean[],
                  ${col("deleted")}::boolean[], ${col("updatedAt")}::bigint[])
        AS u(id, day, time, text, category, repeat, done, deleted, updated_at)
      ON CONFLICT (user_id, id) DO UPDATE
        SET day = excluded.day, time = excluded.time, text = excluded.text, category = excluded.category,
            repeat = excluded.repeat, done = excluded.done, deleted = excluded.deleted, updated_at = excluded.updated_at,
            synced_at = excluded.synced_at
        WHERE excluded.updated_at > tv_entries.updated_at`;
  }
  return json({ saved: entries.map(({ id, updatedAt }) => ({ id, updatedAt })) });
}
