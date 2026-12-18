import { currentUser, error, json, listDevices, revokeDevice, sameOrigin } from "@/lib/session";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Dispositivos vinculados a este código. */
export async function GET(request) {
  const user = await currentUser(request);
  if (!user) return error(401, "Sin sesión");
  return json({ devices: await listDevices(user) }, { headers: { "Cache-Control": "no-store" } });
}

/** Quita otro dispositivo: { id }. Ese dispositivo deja de sincronizarse con este código. */
export async function DELETE(request) {
  if (!sameOrigin(request)) return error(403, "Origen no permitido");
  const user = await currentUser(request);
  if (!user) return error(401, "Sin sesión");
  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? "").toLowerCase();
  if (!UUID.test(id)) return error(400, "Dispositivo no válido");
  if (!(await revokeDevice(user, id))) return error(404, "Ese dispositivo ya no está vinculado.");
  return json({ devices: await listDevices(user) });
}
