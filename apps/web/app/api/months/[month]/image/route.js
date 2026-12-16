import { sql } from "@/lib/neon";
import { currentUser, error, json, monthState, parseMonth, parseStamp, sameOrigin } from "@/lib/session";

const MAX_BYTES = 4 * 1024 * 1024;

/** Tipo real según los primeros bytes (no nos fiamos del Content-Type). */
function sniff(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  const ascii = (from, to) => String.fromCharCode(...b.slice(from, to));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

async function context(request, params) {
  const user = await currentUser(request);
  if (!user) return { fail: error(401, "Sin sesión") };
  const month = parseMonth((await params).month);
  if (!month) return { fail: error(400, "Mes no válido") };
  return { user, month };
}

/** Guarda (o borra, con b64 = null) si el cambio es más reciente que el de Neon. */
async function upsertImage(userId, month, b64, type, stamp) {
  await sql`
    INSERT INTO tv_months (user_id, month, image, image_type, image_updated_at)
    VALUES (${userId}, ${month}, decode(${b64}, 'base64'), ${type}, ${stamp})
    ON CONFLICT (user_id, month) DO UPDATE
      SET image = excluded.image, image_type = excluded.image_type,
          image_updated_at = excluded.image_updated_at
      WHERE excluded.image_updated_at > tv_months.image_updated_at`;
  return monthState(userId, month);
}

export async function GET(request, { params }) {
  const { user, month, fail } = await context(request, params);
  if (fail) return fail;
  const [row] = await sql`
    SELECT encode(image, 'base64') AS b64, image_type, image_updated_at
    FROM tv_months WHERE user_id = ${user.id} AND month = ${month} AND image IS NOT NULL`;
  if (!row) return error(404, "Este mes no tiene imagen");
  return new Response(Buffer.from(row.b64, "base64"), {
    headers: {
      "Content-Type": row.image_type,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Updated-At": String(row.image_updated_at),
    },
  });
}

export async function PUT(request, { params }) {
  if (!sameOrigin(request)) return error(403, "Origen no permitido");
  const { user, month, fail } = await context(request, params);
  if (fail) return fail;
  if (Number(request.headers.get("content-length") || 0) > MAX_BYTES)
    return error(413, "La imagen pesa demasiado (máx. 4 MB).");
  const bytes = Buffer.from(await request.arrayBuffer());
  if (bytes.length === 0) return error(400, "Imagen vacía");
  if (bytes.length > MAX_BYTES) return error(413, "La imagen pesa demasiado (máx. 4 MB).");
  const type = sniff(bytes);
  if (!type) return error(415, "Formato no admitido. Usa JPEG, PNG o WebP.");
  const stamp = parseStamp(request.headers.get("x-updated-at"));
  return json(await upsertImage(user.id, month, bytes.toString("base64"), type, stamp));
}

export async function DELETE(request, { params }) {
  if (!sameOrigin(request)) return error(403, "Origen no permitido");
  const { user, month, fail } = await context(request, params);
  if (fail) return fail;
  const stamp = parseStamp(request.headers.get("x-updated-at"));
  return json(await upsertImage(user.id, month, null, null, stamp));
}
