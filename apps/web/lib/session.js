import "server-only";
import { createHash, randomBytes, randomInt, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { ready, sql } from "./neon";

export const COOKIE = "tv_session";
const COOKIE_MAX_AGE = 400 * 24 * 60 * 60; // máximo que permiten los navegadores
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sin 0/O, 1/I/L
const DAY = 24 * 60 * 60 * 1000;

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

export async function userByCode(code) {
  await ready();
  const [row] = await sql`SELECT id, sync_code FROM tv_users WHERE sync_code = ${code}`;
  return row ? { id: row.id, syncCode: row.sync_code } : null;
}

export async function startSession(userId) {
  const token = randomBytes(32).toString("base64url");
  await sql`INSERT INTO tv_sessions (token_hash, user_id) VALUES (${hash(token)}, ${userId})`;
  return token;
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
    SELECT u.id, u.sync_code, s.last_seen FROM tv_sessions s JOIN tv_users u ON u.id = s.user_id
    WHERE s.token_hash = ${h}`;
  if (!row) return null;
  if (Date.now() - new Date(row.last_seen).getTime() > DAY)
    await sql`UPDATE tv_sessions SET last_seen = now() WHERE token_hash = ${h}`;
  return { id: row.id, syncCode: row.sync_code };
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

/** Límite simple en memoria: n intentos por clave y ventana. */
const buckets = (globalThis.__tintaVivaRate ??= new Map());
export function rateLimited(key, max, windowMs) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || now > b.reset) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return false;
  }
  b.count++;
  return b.count > max;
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
