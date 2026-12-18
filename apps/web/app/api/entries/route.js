import { ready, sql } from "@/lib/neon";
import { currentUser, error, json, parseStamp, sameOrigin } from "@/lib/session";

export const dynamic = "force-dynamic";

const MAX_TEXT = 500;
const MAX_BATCH = 100;
const MAX_ENTRIES = 5000; // notas vivas por usuario
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
// Deben coincidir con CATEGORIES en public/calendario/data.js.
const CATEGORIES = ["personal", "trabajo", "familia", "salud", "ocio", "importante"];
// Deben coincidir con REPEATS en public/calendario/agenda.js.
const REPEATS = ["weekly", "monthly", "yearly"];

/** "YYYY-MM-DD" de un día que existe, o null. */
function parseDay(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value ?? ""));
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return y >= 1900 && y <= 2200 && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d
    ? m[0]
    : null;
}

/** Comprueba y normaliza una nota recibida del dispositivo. */
function parseEntry(raw) {
  if (!raw || typeof raw !== "object") return null;
  const id = String(raw.id ?? "").toLowerCase();
  const day = parseDay(raw.day);
  if (!UUID.test(id) || !day) return null;
  const deleted = raw.deleted === true;
  const time = !deleted && raw.time != null && raw.time !== "" ? String(raw.time) : null;
  if (time !== null && !TIME.test(time)) return null;
  const text = deleted
    ? null
    : typeof raw.text === "string"
      ? raw.text.trim().slice(0, MAX_TEXT)
      : "";
  if (!deleted && !text) return null;
  const category = !deleted && CATEGORIES.includes(raw.category) ? raw.category : null;
  const repeat = !deleted && REPEATS.includes(raw.repeat) ? raw.repeat : null;
  return { id, day, time, text, category, repeat, deleted, updatedAt: parseStamp(raw.updatedAt) };
}

const toEntry = (r) => ({
  id: r.id,
  day: r.day,
  time: r.time,
  text: r.text,
  category: r.category,
  repeat: r.repeat,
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
    SELECT id, to_char(day, 'YYYY-MM-DD') AS day, time, text, category, repeat, deleted, updated_at
    FROM tv_entries WHERE user_id = ${user.id} AND synced_at >= ${since}`;
  return json(
    { entries: rows.map(toEntry), cursor: now - CURSOR_OVERLAP },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** Sube cambios: { entries: [{ id, day, time, text, category, deleted, updatedAt }] }. Gana el más reciente. */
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
      INSERT INTO tv_entries (user_id, id, day, time, text, category, repeat, deleted, updated_at, synced_at)
      SELECT ${user.id}::uuid, u.id, u.day, u.time, u.text, u.category, u.repeat, u.deleted, u.updated_at,
             ${Date.now()}
      FROM unnest(${col("id")}::uuid[], ${col("day")}::date[], ${col("time")}::text[], ${col("text")}::text[],
                  ${col("category")}::text[], ${col("repeat")}::text[], ${col("deleted")}::boolean[],
                  ${col("updatedAt")}::bigint[])
        AS u(id, day, time, text, category, repeat, deleted, updated_at)
      ON CONFLICT (user_id, id) DO UPDATE
        SET day = excluded.day, time = excluded.time, text = excluded.text, category = excluded.category,
            repeat = excluded.repeat, deleted = excluded.deleted, updated_at = excluded.updated_at,
            synced_at = excluded.synced_at
        WHERE excluded.updated_at > tv_entries.updated_at`;
  }
  return json({ saved: entries.map(({ id, updatedAt }) => ({ id, updatedAt })) });
}
