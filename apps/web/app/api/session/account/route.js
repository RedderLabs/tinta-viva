import { currentUser, deleteAccount, error, json, sameOrigin } from "@/lib/session";

/** Borra la cuenta: datos, código y todos los dispositivos vinculados. No se puede deshacer. */
export async function DELETE(request) {
  if (!sameOrigin(request)) return error(403, "Origen no permitido");
  const user = await currentUser(request);
  if (!user) return error(401, "Sin sesión");
  await deleteAccount(user);
  return json({ ok: true });
}
