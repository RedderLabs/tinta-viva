import { sql } from "@/lib/neon";

export const dynamic = "force-dynamic";

/** Para vigilar la web desde fuera: 200 si la base de datos responde, 503 si no. */
export async function GET() {
  const commit = process.env.SOURCE_COMMIT || process.env.GIT_COMMIT || null;
  let db = false;
  try {
    await sql`SELECT 1`;
    db = true;
  } catch {}
  return Response.json(
    { ok: db, db, commit },
    { status: db ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
