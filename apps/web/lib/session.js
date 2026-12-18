import "server-only";
import { createHash, createHmac, randomBytes, randomInt, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { ready, sql } from "./neon";

export const COOKIE = "tv_session";
const COOKIE_MAX_AGE = 400 * 24 * 60 * 60; // máximo que permiten los navegadores
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sin 0/O, 1/I/L
const HOUR = 60 * 60 * 1000;
// Una sesión sin uso en este tiempo caduca. Las quitadas se guardan lo que dura la cookie,
// para que ese dispositivo sepa que lo quitaron y no vuelva a entrar solo con el código guardado.
const SESSION_DAYS = 180;
const REVOKED_DAYS = 400;

/** Borra sesiones caducadas y quitadas antiguas (como mucho una vez al día por proceso). */
function purgeSessions() {
  const last = globalThis.__tintaVivaPurge ?? 0;
  if (Date.now() - last < 24 * HOUR) return;
  globalThis.__tintaVivaPurge = Date.now();
  sql`
    DELETE FROM tv_sessions
    WHERE (revoked_at IS NULL AND last_seen < now() - make_interval(days => ${SESSION_DAYS}))
       OR revoked_at < now() - make_interval(days => ${REVOKED_DAYS})`
    .then(
      () =>
        sql`DELETE FROM tv_users WHERE deleted_at < now() - make_interval(days => ${REVOKED_DAYS})`,
    )
    .catch(() => {
      globalThis.__tintaVivaPurge = last;
    });
}

const hash = (token) => createHash("sha256").update(token).digest("hex");

/** Código de sincronización: TV-XXXX-XXXX-XXXX (≈ 59 bits). */
function newSyncCode() {
  const chars = Array.from({ length: 12 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  return `TV-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8)}`;
}

/** Acepta el código con o sin guiones, en minúsculas o con espacios. */
export function normalizeCode(input) {
  const raw = String(input ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .replace(/^TV/, "");
  if (raw.length !== 12 || [...raw].some((c) => !ALPHABET.includes(c))) return null;
  return `TV-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8)}`;
}

export async function createUser() {
  await ready();
  const id = randomUUID();
  for (let i = 0; i < 5; i++) {
    const code = newSyncCode();
    const rows = await sql`
      INSERT INTO tv_users (id, sync_code) VALUES (${id}, ${code})
      ON CONFLICT (sync_code) DO NOTHING RETURNING id`;
    if (rows.length) return { id, syncCode: code };
  }
  throw new Error("No se pudo generar un código único");
}

/** Borra imágenes, mensajes y notas, anula el código y quita todos los dispositivos (también este). */
export async function deleteAccount(user) {
  await sql`DELETE FROM tv_entries WHERE user_id = ${user.id}`;
  await sql`DELETE FROM tv_months WHERE user_id = ${user.id}`;
  // Un valor que normalizeCode nunca acepta: el código deja de existir.
  await sql`
    UPDATE tv_users SET deleted_at = now(), sync_code = 'borrado-' || id::text WHERE id = ${user.id}`;
  await sql`UPDATE tv_sessions SET revoked_at = now() WHERE user_id = ${user.id} AND revoked_at IS NULL`;
}

/** Da al usuario un código nuevo. Las sesiones abiertas siguen valiendo; el código viejo deja de servir. */
export async function rotateCode(user) {
  for (let i = 0; i < 5; i++) {
    const code = newSyncCode();
    try {
      const rows = await sql`
        UPDATE tv_users SET sync_code = ${code} WHERE id = ${user.id} RETURNING sync_code`;
      if (rows.length) return { ...user, syncCode: code };
      return null;
    } catch {
      // Código repetido (UNIQUE): se prueba con otro.
    }
  }
  throw new Error("No se pudo generar un código único");
}

export async function userByCode(code) {
  await ready();
  const [row] = await sql`SELECT id, sync_code FROM tv_users WHERE sync_code = ${code}`;
  return row ? { id: row.id, syncCode: row.sync_code } : null;
}

/** Nombre legible del dispositivo a partir del User-Agent: "Chrome en Android". */
export function deviceName(request) {
  const ua = request.headers.get("user-agent") || "";
  const browser = /SamsungBrowser/.test(ua)
    ? "Samsung Internet"
    : /Edg\//.test(ua)
      ? "Edge"
      : /OPR\/|Opera/.test(ua)
        ? "Opera"
        : /Firefox\/|FxiOS/.test(ua)
          ? "Firefox"
          : /Chrome\/|CriOS/.test(ua)
            ? "Chrome"
            : /Safari\//.test(ua)
              ? "Safari"
              : null;
  const os = /iPad/.test(ua)
    ? "iPad"
    : /iPhone|iPod/.test(ua)
      ? "iPhone"
      : /Android/.test(ua)
        ? "Android"
        : /CrOS/.test(ua)
          ? "ChromeOS"
          : /Windows/.test(ua)
            ? "Windows"
            : /Mac OS X|Macintosh/.test(ua)
              ? "Mac"
              : /Linux/.test(ua)
                ? "Linux"
                : null;
  if (browser && os) return `${browser} en ${os}`;
  return browser || os || "Dispositivo";
}

export async function startSession(userId, request) {
  const token = randomBytes(32).toString("base64url");
  await sql`
    INSERT INTO tv_sessions (token_hash, user_id, device)
    VALUES (${hash(token)}, ${userId}, ${deviceName(request)})`;
  return token;
}

/** Borra la fila de la cookie actual si ya no vale (p. ej. el dispositivo fue quitado). */
export async function dropStaleSession(request) {
  const token = request.cookies.get(COOKIE)?.value;
  if (token) await sql`DELETE FROM tv_sessions WHERE token_hash = ${hash(token)}`;
}

/** ¿Quitaron este dispositivo desde otro? (Así no vuelve a entrar solo con el código guardado.) */
export async function sessionRevoked(request) {
  const token = request.cookies.get(COOKIE)?.value;
  if (!token) return false;
  await ready();
  const [row] = await sql`
    SELECT 1 FROM tv_sessions WHERE token_hash = ${hash(token)} AND revoked_at IS NOT NULL`;
  return Boolean(row);
}

/** Dispositivos vinculados al código del usuario (el actual primero). */
export async function listDevices(user) {
  const rows = await sql`
    SELECT id, device, created_at, last_seen, token_hash = ${user.tokenHash} AS current
    FROM tv_sessions WHERE user_id = ${user.id} AND revoked_at IS NULL
      AND last_seen > now() - make_interval(days => ${SESSION_DAYS})
    ORDER BY (token_hash = ${user.tokenHash}) DESC, last_seen DESC`;
  return rows.map((r) => ({
    id: r.id,
    name: r.device || "Dispositivo",
    createdAt: new Date(r.created_at).toISOString(),
    lastSeen: new Date(r.last_seen).toISOString(),
    current: r.current,
  }));
}

/** Quita otro dispositivo del código. Devuelve false si no existe o es el actual. */
export async function revokeDevice(user, id) {
  const rows = await sql`
    UPDATE tv_sessions SET revoked_at = now()
    WHERE id = ${id} AND user_id = ${user.id} AND revoked_at IS NULL
      AND token_hash <> ${user.tokenHash}
    RETURNING id`;
  return rows.length > 0;
}

export function setSessionCookie(res, token) {
  res.cookies.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });
  return res;
}

export async function endSession(request, res) {
  const token = request.cookies.get(COOKIE)?.value;
  if (token) await sql`DELETE FROM tv_sessions WHERE token_hash = ${hash(token)}`;
  res.cookies.delete(COOKIE);
  return res;
}

/** Usuario de la sesión actual o null. */
export async function currentUser(request) {
  const token = request.cookies.get(COOKIE)?.value;
  if (!token) return null;
  await ready();
  const h = hash(token);
  const [row] = await sql`
    SELECT u.id, u.sync_code, s.last_seen, s.device FROM tv_sessions s JOIN tv_users u ON u.id = s.user_id
    WHERE s.token_hash = ${h} AND s.revoked_at IS NULL
      AND s.last_seen > now() - make_interval(days => ${SESSION_DAYS})`;
  if (!row) return null;
  purgeSessions();
  // Última vez visto: se actualiza como mucho cada hora. Las sesiones antiguas, sin nombre, lo reciben aquí.
  if (Date.now() - new Date(row.last_seen).getTime() > HOUR || !row.device)
    await sql`
      UPDATE tv_sessions SET last_seen = now(), device = coalesce(device, ${deviceName(request)})
      WHERE token_hash = ${h}`;
  return { id: row.id, syncCode: row.sync_code, tokenHash: h };
}

/** Las peticiones que cambian datos deben venir de este mismo sitio. */
export function sameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") !== "cross-site";
  // Detrás de Cloudflare/Traefik el servidor ve http:// aunque el navegador use https://,
  // así que se compara solo el host (dominio y puerto) con el que pidió el navegador.
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export const json = (data, init) => NextResponse.json(data, init);
export const error = (status, message) => NextResponse.json({ error: message }, { status });

/** Límite en memoria (si la base de datos falla). Borra las claves caducadas de vez en cuando. */
const buckets = (globalThis.__tintaVivaRate ??= new Map());
function memoryLimited(key, max, windowMs) {
  const now = Date.now();
  if (buckets.size > 1000) for (const [k, b] of buckets) if (now > b.reset) buckets.delete(k);
  const b = buckets.get(key);
  if (!b || now > b.reset) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return false;
  }
  b.count++;
  return b.count > max;
}

// La clave lleva la IP: en la base de datos se guarda solo un HMAC (no la IP) y se borra al caducar.
const rateKey = (key) =>
  createHmac("sha256", process.env.RATE_LIMIT_SECRET || process.env.DATABASE_URL || "tinta-viva")
    .update(key)
    .digest("hex");

/** Borra contadores caducados (como mucho una vez por hora y proceso). */
function purgeRate() {
  const last = globalThis.__tintaVivaRatePurge ?? 0;
  if (Date.now() - last < HOUR) return;
  globalThis.__tintaVivaRatePurge = Date.now();
  sql`DELETE FROM tv_rate WHERE reset_at < now()`.catch(() => {
    globalThis.__tintaVivaRatePurge = last;
  });
}

/** n intentos por clave y ventana. Se guarda en Neon: no se pierde al desplegar
 *  y vale para todas las instancias. Si Neon falla, se cuenta en memoria. */
export async function rateLimited(key, max, windowMs) {
  try {
    await ready();
    const [row] = await sql`
      INSERT INTO tv_rate (key, count, reset_at)
      VALUES (${rateKey(key)}, 1, now() + make_interval(secs => ${windowMs / 1000}))
      ON CONFLICT (key) DO UPDATE SET
        count = CASE WHEN tv_rate.reset_at < now() THEN 1 ELSE tv_rate.count + 1 END,
        reset_at = CASE WHEN tv_rate.reset_at < now() THEN excluded.reset_at ELSE tv_rate.reset_at END
      RETURNING count`;
    purgeRate();
    return row.count > max;
  } catch {
    return memoryLimited(key, max, windowMs);
  }
}

export const clientIp = (request) =>
  request.headers.get("cf-connecting-ip") ||
  request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
  request.headers.get("x-real-ip") ||
  "local";

const toMonth = (r, month) => ({
  month,
  imageUpdatedAt: Number(r?.image_updated_at ?? 0),
  hasImage: Boolean(r?.has_image),
  message: r?.message ?? null,
  messageUpdatedAt: Number(r?.message_updated_at ?? 0),
});

/** Estado (sin las imágenes) de un mes. */
export async function monthState(userId, month) {
  const [r] = await sql`
    SELECT image_updated_at, image IS NOT NULL AS has_image, message, message_updated_at
    FROM tv_months WHERE user_id = ${userId} AND month = ${month}`;
  return toMonth(r, month);
}

/** Estado completo del usuario para sincronizar el dispositivo. */
export async function profile(user) {
  const rows = await sql`
    SELECT month, image_updated_at, image IS NOT NULL AS has_image, message, message_updated_at
    FROM tv_months WHERE user_id = ${user.id}`;
  const byMonth = new Map(rows.map((r) => [Number(r.month), r]));
  return {
    code: user.syncCode,
    months: Array.from({ length: 12 }, (_, i) => toMonth(byMonth.get(i + 1), i + 1)),
  };
}

export function parseMonth(value) {
  const m = Number(value);
  return Number.isInteger(m) && m >= 1 && m <= 12 ? m : null;
}

/** Marca de tiempo del dispositivo; nunca en el futuro respecto al servidor. */
export function parseStamp(value) {
  const t = Number(value);
  if (!Number.isFinite(t) || t <= 0) return Date.now();
  return Math.min(Math.round(t), Date.now());
}
