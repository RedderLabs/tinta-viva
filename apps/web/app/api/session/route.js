import {
  clientIp,
  createUser,
  currentUser,
  dropStaleSession,
  endSession,
  error,
  json,
  profile,
  rateLimited,
  sameOrigin,
  setSessionCookie,
  startSession,
} from "@/lib/session";

/** Crea un usuario con su código si este dispositivo aún no tiene sesión. */
export async function POST(request) {
  if (!sameOrigin(request)) return error(403, "Origen no permitido");
  const existing = await currentUser(request);
  if (existing) return json({ ...(await profile(existing)), created: false });
  if (await rateLimited(`new:${clientIp(request)}`, 20, 60 * 60 * 1000))
    return error(429, "Demasiados intentos. Prueba más tarde.");
  await dropStaleSession(request); // p. ej. la de un dispositivo que se quitó desde otro
  const user = await createUser();
  const res = json({ ...(await profile(user)), created: true });
  return setSessionCookie(res, await startSession(user.id, request));
}

/** Cierra la sesión de este dispositivo (los datos siguen ligados al código). */
export async function DELETE(request) {
  if (!sameOrigin(request)) return error(403, "Origen no permitido");
  return endSession(request, json({ ok: true }));
}
