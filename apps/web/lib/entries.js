// Validación de las notas de la agenda que llegan de los dispositivos (/api/entries).
// Aparte de la ruta para poder probarla sin base de datos.
import { parseStamp } from "./session.js";

export const MAX_TEXT = 500;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
// Deben coincidir con CATEGORIES en public/calendario/data.js.
export const CATEGORIES = ["personal", "trabajo", "familia", "salud", "ocio", "importante"];
// Deben coincidir con REPEATS en public/calendario/agenda-lib.js.
export const REPEATS = ["weekly", "monthly", "yearly"];

/** "YYYY-MM-DD" de un día que existe, o null. */
export function parseDay(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value ?? ""));
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return y >= 1900 && y <= 2200 && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d
    ? m[0]
    : null;
}

/** Comprueba y normaliza una nota recibida del dispositivo. */
export function parseEntry(raw) {
  if (!raw || typeof raw !== "object") return null;
  const id = String(raw.id ?? "").toLowerCase();
  const day = parseDay(raw.day);
  if (!UUID.test(id) || !day) return null;
  const deleted = raw.deleted === true;
  const time = !deleted && raw.time != null && raw.time !== "" ? String(raw.time) : null;
  if (time !== null && !TIME.test(time)) return null;
  const text = deleted
    ? null
    : typeof raw.text === "string"
      ? raw.text.trim().slice(0, MAX_TEXT)
      : "";
  if (!deleted && !text) return null;
  const category = !deleted && CATEGORIES.includes(raw.category) ? raw.category : null;
  const repeat = !deleted && REPEATS.includes(raw.repeat) ? raw.repeat : null;
  const done = !deleted && raw.done === true;
  return { id, day, time, text, category, repeat, done, deleted, updatedAt: parseStamp(raw.updatedAt) };
}
