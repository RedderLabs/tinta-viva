import {
  clientIp,
  currentUser,
  error,
  json,
  profile,
  rateLimited,
  rotateCode,
  sameOrigin,
} from "@/lib/session";

/** Cambia el código de sincronización. Los dispositivos ya vinculados siguen funcionando. */
export async function POST(request) {
  if (!sameOrigin(request)) return error(403, "Origen no permitido");
  const user = await currentUser(request);
  if (!user) return error(401, "Sin sesión");
  if (await rateLimited(`code:${clientIp(request)}`, 5, 60 * 60 * 1000))
    return error(429, "Has cambiado el código muchas veces. Prueba más tarde.");
  const next = await rotateCode(user);
  if (!next) return error(401, "Sin sesión");
  return json(await profile(next));
}
