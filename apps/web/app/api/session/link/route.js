import {
  clientIp,
  endSession,
  error,
  json,
  normalizeCode,
  profile,
  rateLimited,
  sameOrigin,
  setSessionCookie,
  startSession,
  userByCode,
} from "@/lib/session";

/** Vincula este dispositivo a un código existente. */
export async function POST(request) {
  if (!sameOrigin(request)) return error(403, "Origen no permitido");
  if (await rateLimited(`link:${clientIp(request)}`, 10, 15 * 60 * 1000))
    return error(429, "Demasiados intentos. Espera unos minutos.");
  const body = await request.json().catch(() => ({}));
  const code = normalizeCode(body.code);
  const user = code && (await userByCode(code));
  if (!user) return error(404, "Ese código no existe. Revísalo e inténtalo de nuevo.");
  const res = json(await profile(user));
  await endSession(request, res);
  return setSessionCookie(res, await startSession(user.id, request));
}
