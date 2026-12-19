export const dynamic = "force-dynamic";

/**
 * Para el health check de Coolify: 200 si el servidor está en marcha.
 * No mira la base de datos a propósito: si Neon falla, el calendario sigue funcionando en el
 * dispositivo y Coolify no debe dejar de servir la web. Para eso está /api/health.
 */
export function GET() {
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
