import { sql } from "@/lib/neon";
import { currentUser, error, json, monthState, parseMonth, parseStamp, sameOrigin } from "@/lib/session";

const MAX_CHARS = 50;

export async function PUT(request, { params }) {
  if (!sameOrigin(request)) return error(403, "Origen no permitido");
  const user = await currentUser(request);
  if (!user) return error(401, "Sin sesión");
  const month = parseMonth((await params).month);
  if (!month) return error(400, "Mes no válido");
  const body = await request.json().catch(() => null);
  if (!body || (body.message !== null && typeof body.message !== "string"))
    return error(400, "Mensaje no válido");
  const message = body.message === null ? null : body.message.slice(0, MAX_CHARS);
  const stamp = parseStamp(body.updatedAt);
  await sql`
    INSERT INTO tv_months (user_id, month, message, message_updated_at)
    VALUES (${user.id}, ${month}, ${message}, ${stamp})
    ON CONFLICT (user_id, month) DO UPDATE
      SET message = excluded.message, message_updated_at = excluded.message_updated_at
      WHERE excluded.message_updated_at > tv_months.message_updated_at`;
  return json(await monthState(user.id, month));
}
