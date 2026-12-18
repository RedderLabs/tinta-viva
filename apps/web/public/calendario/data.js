// Tinta Viva — datos compartidos del calendario y de la página de ajustes.
import { occursOn, repeatOf } from "./agenda-lib.js";

export const months = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];
export const sample = [
  "El frío también guarda luz.",
  "La nieve amortigua el mundo.",
  "Todo empieza con un brote.",
  "La lluvia también dibuja.",
  "No hay prisa para florecer.",
  "El mar se guarda el sol.",
  "Que la marea te encuentre.",
  "Un poco más de verano.",
  "La luz cambia de sitio.",
  "El bosque escribe en ocre.",
  "Cada hoja tiene su viaje.",
  "La noche también brilla.",
];

const winter = `<path fill="#ece8e3" d="M0 156 57 86l29 36 46-65 48 77v106H0Z"/><path fill="#a1b6d4" d="m57 86 29 36 46-65 48 77-38-29-10 13-17-10-29 32L59 113l-25 15Z"/><path fill="#819bba" d="M0 179q46-35 98 3t82-5v63H0Z"/><path fill="#e5ecef" d="M0 197q40-18 81-2t99-7v52H0Z"/><path fill="#394b6f" d="m38 119-19 40h12l-17 24h44l-14-24h10zm111 31-17 33h11l-14 21h39l-13-21h9Z"/><g fill="#fff2db"><circle cx="23" cy="40" r="2"/><circle cx="48" cy="60" r="3"/><circle cx="158" cy="31" r="2"/><circle cx="95" cy="53" r="2"/><circle cx="18" cy="108" r="2"/><circle cx="161" cy="99" r="2"/></g>`;
const spring = `<path fill="#76966e" d="M0 143q75-28 180 18v79H0Z"/><path fill="#365f53" d="M0 193q82-42 180-14v61H0Z"/><path stroke="#244f42" stroke-width="5" fill="none" d="M36 214q8-52-5-77m63 85q-8-72 2-115m37 116q-1-46 22-78"/><path fill="#8ebd78" d="M38 184q-24-25-30-9 6 13 30 9m50-14q22-35 35-24-2 16-35 24m49 27q9-24 23-16-4 13-23 16"/><g fill="#f6947c"><circle cx="31" cy="123" r="15"/><circle cx="44" cy="137" r="13"/><circle cx="20" cy="141" r="13"/><circle cx="96" cy="100" r="22"/><circle cx="74" cy="110" r="13"/><circle cx="111" cy="120" r="15"/><circle cx="154" cy="140" r="16"/><circle cx="165" cy="154" r="12"/></g><g fill="#ffdd78"><circle cx="31" cy="136" r="7"/><circle cx="94" cy="111" r="9"/><circle cx="154" cy="150" r="7"/></g>`;
const summer = `<path fill="#357b83" d="M0 115q44-9 92 6t88-4v123H0Z"/><path fill="#79c7c2" d="M0 140q48-11 92 8t88 0v14q-34 12-88-6t-92 0Z"/><path fill="#23616d" d="M0 171q40 11 97-4t83 10v63H0Z"/><path fill="#f1c282" d="M0 216q69-43 180-22v46H0Z"/><path fill="#f9e7a8" d="M0 218q80-46 180-24v8q-103-22-180 21Z"/><path fill="#f8e7d3" d="M114 132 125 94l2 38zm-7 5 29 1-4 5h-20Z"/><path fill="none" stroke="#f9e4ad" stroke-linecap="round" d="M14 95q7-7 13-1 6-8 13-4m6-14q6-7 12-1 6-8 12-6"/>`;
const autumn = `<path fill="#8e594a" d="M0 163q55-37 180 7v70H0Z"/><path fill="#593e45" d="M0 201q75-30 180-4v43H0Z"/><path d="M142 240Q130 143 66 55m66 123q9-65 34-111m-54 70Q80 97 25 95m101 64q-4-72 15-113" fill="none" stroke="#593b3c" stroke-width="5" stroke-linecap="round"/><g stroke="#6e4139" stroke-width="1.4"><path fill="#ee8056" d="M69 65Q32 64 32 27q39 5 37 38Z"/><path fill="#e4b64f" d="M132 100q-18-41 12-65 16 38-12 65Z"/><path fill="#b95049" d="M156 91q-6-32 19-49 10 30-19 49Z"/><path fill="#e88b5d" d="M60 108q-41 5-52-23 36-11 52 23Z"/><path fill="#deaa49" d="M84 181q-25-8-34-34 35-2 34 34Z"/></g>`;
export function illustration(m) {
  const s = m === 11 || m < 2 ? 0 : m < 5 ? 1 : m < 8 ? 2 : 3,
    colors = ["#677fa8", "#e4d4ae", "#94c9bb", "#ddb888"],
    suns = ["#f6daab", "#fff0ad", "#ffe086", "#f2cc7c"];
  const p = m % 3;
  return `<svg viewBox="0 0 180 240" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><path fill="${colors[s]}" d="M0 0h180v240H0z"/><circle cx="${49 + p * 25}" cy="${55 + p * 6}" r="${22 + p * 3}" fill="${suns[s]}"/>${[winter, spring, summer, autumn][s]}</svg>`;
}

// ---------------------------------------------------------------------------
// Datos del usuario: SQLite en el dispositivo (db-worker.js) + respaldo en Neon (/api).
// Todo cambio se guarda primero aquí (pendiente) y luego se sincroniza.
// ---------------------------------------------------------------------------
export const MAX_MESSAGE = 50;
export const MAX_ENTRY = 500; // caracteres por nota de la agenda (igual que en /api/entries)

/** Colores para las categorías: todos se leen bien como texto sobre fondo claro (4,5:1 o más). */
export const CATEGORY_COLORS = [
  { color: "#2637bd", name: "Azul" },
  { color: "#0b6e99", name: "Azul mar" },
  { color: "#0f7b6c", name: "Verde azulado" },
  { color: "#2b7a0b", name: "Verde" },
  { color: "#965a00", name: "Ocre" },
  { color: "#7c4a1e", name: "Marrón" },
  { color: "#c2255c", name: "Frambuesa" },
  { color: "#b42318", name: "Rojo" },
  { color: "#7048e8", name: "Violeta" },
  { color: "#4b5563", name: "Gris" },
];
/** Categorías por defecto (los id deben coincidir con /api/entries). */
export const DEFAULT_CATEGORIES = [
  { id: "personal", name: "Personal", color: "#2637bd" },
  { id: "trabajo", name: "Trabajo", color: "#0f7b6c" },
  { id: "familia", name: "Familia", color: "#965a00" },
  { id: "salud", name: "Salud", color: "#c2255c" },
  { id: "ocio", name: "Ocio", color: "#7048e8" },
  { id: "importante", name: "Importante", color: "#b42318" },
];
export const CATEGORY_STORAGE_KEY = "tinta-viva-categorias";
export const MAX_CATEGORY_NAME = 20;
/** Nombre y color que se han cambiado en este dispositivo: { id: { name, color } }. */
function savedCategories() {
  try {
    return JSON.parse(globalThis.localStorage?.getItem(CATEGORY_STORAGE_KEY) || "{}") || {};
  } catch {
    return {};
  }
}
/** Categorías con los cambios de este dispositivo (solo nombres y colores válidos). */
export const CATEGORIES = DEFAULT_CATEGORIES.map((c) => {
  const saved = savedCategories()[c.id] ?? {};
  const name = typeof saved.name === "string" ? saved.name.trim().slice(0, MAX_CATEGORY_NAME) : "";
  const color = CATEGORY_COLORS.some((x) => x.color === saved.color) ? saved.color : c.color;
  return { id: c.id, name: name || c.name, color };
});
/** Guarda el nombre y el color de las categorías en este dispositivo. */
export function saveCategories(list) {
  const out = {};
  for (const c of list) {
    const def = DEFAULT_CATEGORIES.find((d) => d.id === c.id);
    if (!def) continue;
    const name = String(c.name ?? "").trim().slice(0, MAX_CATEGORY_NAME);
    out[c.id] = { name: name || def.name, color: c.color };
  }
  try {
    localStorage.setItem(CATEGORY_STORAGE_KEY, JSON.stringify(out));
  } catch {}
}
/** Categoría por id; las notas sin categoría (o de una que ya no existe) son «Personal». */
export const categoryOf = (id) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
export const monthName = (m) => months[m].toLowerCase();

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Texto para el usuario a partir de un error. */
export const errorText = (e) =>
  e instanceof HttpError ? e.message : "Sin conexión. Comprueba tu red e inténtalo de nuevo.";

async function api(method, path, body, type, headers = {}) {
  const init = { method, credentials: "same-origin", headers: { ...headers } };
  if (body !== undefined) {
    init.headers["Content-Type"] = type ?? "application/json";
    init.body = type ? body : JSON.stringify(body);
  }
  const res = await fetch(`/api${path}`, init);
  const data = res.headers.get("content-type")?.includes("json")
    ? await res.json().catch(() => null)
    : null;
  if (res.status === 401) {
    // Quitado desde otro dispositivo: no debe volver a entrar solo con el código guardado.
    if (data?.revoked) throw Object.assign(new HttpError(401, data.error), { revoked: true });
    return null;
  }
  if (!res.ok) throw new HttpError(res.status, data?.error || "Error del servidor.");
  return data;
}

/** Cliente del Worker de SQLite. */
function openLocalDb() {
  const worker = new Worker(new URL("./db-worker.js", import.meta.url), { type: "module" });
  let seq = 0;
  const pending = new Map();
  worker.onmessage = ({ data }) => {
    const p = pending.get(data.id);
    if (!p) return;
    pending.delete(data.id);
    data.error ? p.reject(new Error(data.error)) : p.resolve(data.result);
  };
  const call = (op, ...args) =>
    new Promise((resolve, reject) => {
      const id = ++seq;
      pending.set(id, { resolve, reject });
      worker.postMessage({ id, op, args });
    });
  document.addEventListener("visibilitychange", () =>
    call(document.visibilityState === "hidden" ? "pause" : "resume").catch(() => {}),
  );
  return call;
}

/** Reduce la foto a 1600 px como máximo y la pasa a JPEG. */
async function prepareImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * scale));
    c.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const out = c.getContext("2d", { alpha: false });
    out.fillStyle = "#f4f2ec";
    out.fillRect(0, 0, c.width, c.height);
    out.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.85));
    if (!blob) throw new Error("toBlob");
    return new Uint8Array(await blob.arrayBuffer());
  } catch {
    throw new HttpError(0, "No se pudo abrir la imagen. Prueba con un archivo JPEG, PNG o WebP.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Pasa al SQLite lo que versiones anteriores guardaban en el navegador (queda pendiente de subir). */
async function migrateLegacy(local, rows) {
  const has = (m, kind) => rows.some((r) => r.month === m && r[`${kind}_updated_at`] > 0);
  const prefix = "calendario-hidrocromico-v1:";
  const now = Date.now();
  for (let m = 1; m <= 12; m++) {
    try {
      const msg = localStorage.getItem(`${prefix}mensaje:${m}`);
      if (msg !== null && !has(m, "message"))
        await local("setMessage", m, msg.slice(0, MAX_MESSAGE), now, 1);
      const dataUrl = localStorage.getItem(`${prefix}foto:${m}`);
      if (dataUrl && !has(m, "image")) {
        const blob = await (await fetch(dataUrl)).blob();
        await local(
          "setImage",
          m,
          new Uint8Array(await blob.arrayBuffer()),
          blob.type || "image/jpeg",
          now,
          1,
        );
      }
      localStorage.removeItem(`${prefix}mensaje:${m}`);
      localStorage.removeItem(`${prefix}foto:${m}`);
    } catch {}
  }
  try {
    const dbs = (await indexedDB.databases?.()) ?? [];
    if (!dbs.some((d) => d.name === "tinta-viva-calendario")) return;
    const old = await new Promise((resolve, reject) => {
      const r = indexedDB.open("tinta-viva-calendario", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("fotos");
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    for (let m = 1; m <= 12; m++) {
      if (has(m, "image")) continue;
      const blob = await new Promise((resolve) => {
        const req = old.transaction("fotos").objectStore("fotos").get(m);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      });
      if (blob)
        await local(
          "setImage",
          m,
          new Uint8Array(await blob.arrayBuffer()),
          blob.type || "image/jpeg",
          now,
          1,
        );
    }
    old.close();
    indexedDB.deleteDatabase("tinta-viva-calendario");
  } catch {}
}

/** Formatea un código mientras se escribe: "tvabcd ef" → "TV-ABCD-EF". Los guiones y el
 *  prefijo TV se ponen solos (también al pegar el código con o sin ellos). */
export function formatCode(input) {
  let raw = String(input ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  if (raw === "T" || raw === "TV") return raw; // empezando a escribir el prefijo
  if (raw.startsWith("TV")) raw = raw.slice(2);
  const body = raw.slice(0, 12);
  return body ? `TV-${body.match(/.{1,4}/g).join("-")}` : "";
}

// ---- Copia de seguridad (exportar / importar) ----
const MAX_IMAGE = 4 * 1024 * 1024; // igual que /api/months/[month]/image
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function toBase64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/** Tipo real de la imagen según sus primeros bytes, o null. */
function imageType(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  const ascii = (from, to) => String.fromCharCode(...b.subarray(from, to));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

/** Marca de tiempo válida (ms), nunca en el futuro; 0 si no vale. */
const stampOf = (v) =>
  Number.isFinite(Number(v)) && Number(v) > 0 ? Math.min(Math.round(Number(v)), Date.now()) : 0;

function validDay(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value ?? ""));
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return (
    +m[1] >= 1900 && +m[1] <= 2200 && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3]
  );
}

/** Comprueba un archivo exportado y lo normaliza. Lo que no sea válido se ignora. */
export function parseBackup(data) {
  if (!data || data.app !== "tinta-viva" || data.version !== 1)
    throw new HttpError(0, "Este archivo no es una copia de Tinta Viva.");
  const months = [];
  for (const m of Array.isArray(data.months) ? data.months : []) {
    const month = Number(m?.month);
    if (!Number.isInteger(month) || month < 1 || month > 12) continue;
    const message =
      typeof m.message === "string" && m.message.trim() ? m.message.slice(0, MAX_MESSAGE) : null;
    let image = null;
    if (m.image) {
      try {
        const bin = atob(String(m.image.data));
        const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
        const type = imageType(bytes);
        if (type && bytes.length <= MAX_IMAGE) image = { bytes, type };
      } catch {}
    }
    months.push({
      month,
      message,
      messageUpdatedAt: stampOf(m.messageUpdatedAt),
      image,
      // Si la imagen venía pero no es válida, no se toca la del dispositivo.
      imageUpdatedAt: m.image && !image ? 0 : stampOf(m.imageUpdatedAt),
    });
  }
  const entries = [];
  for (const e of Array.isArray(data.entries) ? data.entries : []) {
    const id = String(e?.id ?? "").toLowerCase();
    const text = typeof e?.text === "string" ? e.text.trim().slice(0, MAX_ENTRY) : "";
    const time = e?.time && /^([01]\d|2[0-3]):[0-5]\d$/.test(e.time) ? e.time : null;
    const updatedAt = stampOf(e?.updatedAt);
    if (!UUID.test(id) || !validDay(e.day) || !text || !updatedAt) continue;
    const repeat = repeatOf(e.repeat)?.id ?? null;
    const done = e.done === true;
    entries.push({ id, day: e.day, time, text, category: categoryOf(e.category).id, repeat, done, updatedAt });
  }
  return { months, entries };
}

/** Qué notas bajadas del servidor se guardan aquí. Gana la más reciente; si una nota se cambió
 *  aquí y aún no se ha subido, no se pisa (`skipped`: se vuelve a mirar en la próxima sincronización).
 *  `local`: [{ id, updated_at, dirty }] de este dispositivo. */
export function mergeRemote(remote, local) {
  const known = new Map(local.map((e) => [e.id, e]));
  const apply = [];
  let skipped = false;
  for (const e of remote) {
    const l = known.get(e.id);
    if (e.updatedAt <= (l?.updated_at ?? 0)) continue;
    if (l?.dirty) skipped = true;
    else apply.push(e);
  }
  return { apply, skipped };
}

export function createStore() {
  const local = openLocalDb();
  const empty = () => ({ hasImage: false, imageUpdatedAt: 0, message: null, messageUpdatedAt: 0 });
  const state = {
    code: null,
    loaded: false,
    online: navigator.onLine,
    persistent: true,
    pending: 0, // meses con cambios sin subir
    pendingEntries: false, // notas de la agenda sin subir
    syncing: false,
    months: Array.from({ length: 12 }, empty),
    entries: new Map(), // "YYYY-MM-DD" → [{ id, day, time, text, category, repeat, done, updatedAt }] (sin repetir)
    recurring: [], // notas que se repiten (cada semana, mes o año)
  };
  const urls = new Map(); // mes → { url, stamp }
  const listeners = new Set();
  const emit = () => listeners.forEach((f) => f(state));

  /** Vuelve a leer el SQLite y prepara las URLs de las imágenes. */
  async function refresh() {
    const rows = await local("rows");
    state.months = Array.from({ length: 12 }, empty);
    for (const r of rows)
      state.months[r.month - 1] = {
        hasImage: !!r.has_image,
        imageUpdatedAt: r.image_updated_at,
        message: r.message,
        messageUpdatedAt: r.message_updated_at,
      };
    state.pending = rows.filter((r) => r.image_dirty || r.message_dirty).length;
    state.entries = new Map();
    state.recurring = [];
    for (const e of await local("entries")) {
      const entry = {
        id: e.id,
        day: e.day,
        time: e.time,
        text: e.text,
        category: categoryOf(e.category).id,
        repeat: repeatOf(e.repeat)?.id ?? null,
        done: !!e.done,
        updatedAt: e.updated_at,
      };
      if (entry.repeat) state.recurring.push(entry);
      else state.entries.set(e.day, [...(state.entries.get(e.day) ?? []), entry]);
    }
    state.pendingEntries = await local("hasDirtyEntries");
    for (let m = 0; m < 12; m++) {
      const x = state.months[m];
      const cur = urls.get(m);
      if (!x.hasImage) {
        if (cur) (URL.revokeObjectURL(cur.url), urls.delete(m));
      } else if (cur?.stamp !== x.imageUpdatedAt) {
        const img = await local("image", m + 1);
        if (!img) continue;
        if (cur) URL.revokeObjectURL(cur.url);
        urls.set(m, {
          url: URL.createObjectURL(new Blob([img.bytes], { type: img.type })),
          stamp: x.imageUpdatedAt,
        });
      }
    }
    state.loaded = true;
    emit();
    return rows;
  }

  let syncing = null;
  let again = false;
  /** Sube lo pendiente y baja lo que haya cambiado en otros dispositivos.
   *  Si se pide mientras ya hay una en marcha, se repite al terminar. */
  function sync() {
    if (syncing) {
      again = true;
      return syncing;
    }
    return (syncing = (async () => {
      try {
        do {
          again = false;
          await syncOnce();
        } while (again);
      } finally {
        syncing = null;
      }
    })());
  }

  /** Sesión de este dispositivo. Si se perdió la cookie, se recupera con el código guardado en su SQLite. */
  async function session() {
    let me;
    try {
      me = await api("GET", "/me");
    } catch (e) {
      if (!e.revoked) throw e;
      // Lo quitaron de su código desde otro dispositivo: se borra la copia local y empieza con uno nuevo.
      await local("reset");
      for (const { url } of urls.values()) URL.revokeObjectURL(url);
      urls.clear();
      state.removed = true;
      return api("POST", "/session");
    }
    if (me) return me;
    const saved = await local("getMeta", "code");
    if (saved) {
      try {
        return await api("POST", "/session/link", { code: saved });
      } catch (e) {
        if (!(e instanceof HttpError && e.status === 404)) throw e;
      }
    }
    me = await api("POST", "/session");
    if (saved) await local("markAllDirty"); // el código guardado ya no existe: se sube todo al nuevo
    return me;
  }

  async function syncOnce() {
    {
      state.syncing = true;
      emit();
      try {
        let me = await session();
        const saved = await local("getMeta", "code");
        if (
          saved &&
          saved !== me.code &&
          !(await local("rows")).some((r) => r.image_dirty || r.message_dirty) &&
          !(await local("hasDirtyEntries"))
        ) {
          await local("reset"); // los datos locales eran de otro código
        }
        state.code = me.code;
        await local("setMeta", "code", me.code);

        // 1) Subir cambios de este dispositivo.
        for (const r of await local("rows")) {
          if (r.image_dirty) {
            const stamp = { "X-Updated-At": String(r.image_updated_at) };
            const img = r.has_image ? await local("image", r.month) : null;
            const done = img
              ? await api(
                  "PUT",
                  `/months/${r.month}/image`,
                  new Blob([img.bytes], { type: img.type }),
                  img.type,
                  stamp,
                )
              : await api("DELETE", `/months/${r.month}/image`, undefined, undefined, stamp);
            if (done) await local("markClean", r.month, "image", r.image_updated_at);
          }
          if (r.message_dirty) {
            const done = await api("PUT", `/months/${r.month}/message`, {
              message: r.message,
              updatedAt: r.message_updated_at,
            });
            if (done) await local("markClean", r.month, "message", r.message_updated_at);
          }
        }

        // 2) Bajar lo que sea más reciente en Neon.
        me = await api("GET", "/me");
        const rows = new Map((await local("rows")).map((r) => [r.month, r]));
        for (const x of me.months) {
          const l = rows.get(x.month);
          if (x.imageUpdatedAt > (l?.image_updated_at ?? 0) && !l?.image_dirty) {
            if (!x.hasImage) await local("setImage", x.month, null, null, x.imageUpdatedAt, 0);
            else {
              const res = await fetch(`/api/months/${x.month}/image`, {
                credentials: "same-origin",
              });
              if (res.ok) {
                const bytes = new Uint8Array(await res.arrayBuffer());
                const type = res.headers.get("content-type") || "image/jpeg";
                await local(
                  "setImage",
                  x.month,
                  bytes,
                  type,
                  Number(res.headers.get("x-updated-at")) || x.imageUpdatedAt,
                  0,
                );
              }
            }
          }
          if (x.messageUpdatedAt > (l?.message_updated_at ?? 0) && !l?.message_dirty)
            await local("setMessage", x.month, x.message, x.messageUpdatedAt, 0);
        }
        await syncEntries();
        state.online = true;
      } catch {
        state.online = false; // se reintentará al volver la conexión
      } finally {
        state.syncing = false;
      }
      await refresh();
    }
  }

  /** Agenda: sube las notas cambiadas (de 100 en 100) y baja las más recientes de Neon. */
  async function syncEntries() {
    for (let round = 0; round < 50; round++) {
      const dirty = await local("dirtyEntries");
      if (!dirty.length) break;
      const done = await api("POST", "/entries", {
        entries: dirty.map((e) => ({
          id: e.id,
          day: e.day,
          time: e.time,
          text: e.text,
          category: e.category,
          repeat: e.repeat ?? null,
          done: !!e.done,
          deleted: !!e.deleted,
          updatedAt: e.updated_at,
        })),
      });
      if (!done) return;
      for (const e of dirty) await local("markEntryClean", e.id, e.updated_at);
    }
    // Solo lo que el servidor recibió desde la última vez (el cursor se borra con «reset»).
    const since = Number(await local("getMeta", "entriesCursor")) || 0;
    const remote = await api("GET", `/entries${since ? `?since=${since}` : ""}`);
    if (!remote) return;
    const { apply, skipped } = mergeRemote(remote.entries, await local("entryStamps"));
    for (const e of apply) await local("putEntry", e, 0);
    if (remote.cursor && !skipped) await local("setMeta", "entriesCursor", String(remote.cursor));
  }

  /** Nota guardada por id (también las que se repiten). */
  const findEntry = (id) =>
    state.recurring.find((e) => e.id === id) ??
    [...state.entries.values()].flat().find((e) => e.id === id);

  async function saveEntry(entry) {
    await local("putEntry", { ...entry, updatedAt: Date.now() }, 1);
    await refresh();
    sync();
  }

  async function load() {
    const { persistent } = await local("init");
    state.persistent = persistent;
    state.code = await local("getMeta", "code");
    await migrateLegacy(local, await local("rows"));
    await refresh();
    return sync();
  }

  addEventListener("online", () => sync());
  document.addEventListener(
    "visibilitychange",
    () => document.visibilityState === "visible" && state.loaded && sync(),
  );

  async function setImage(m, file) {
    const bytes = await prepareImage(file);
    await local("setImage", m + 1, bytes, "image/jpeg", Date.now(), 1);
    await refresh();
    sync();
  }

  async function removeImage(m) {
    await local("setImage", m + 1, null, null, Date.now(), 1);
    await refresh();
    sync();
  }

  async function setMessage(m, text) {
    const value = text.trim() ? text.slice(0, MAX_MESSAGE) : null;
    await local("setMessage", m + 1, value, Date.now(), 1);
    await refresh();
    sync();
  }

  /** Pasa este dispositivo a otro código: se sustituyen sus datos por los de ese código. */
  async function link(code) {
    await sync(); // lo pendiente se sube antes al código actual
    await api("POST", "/session/link", { code });
    await local("reset");
    for (const { url } of urls.values()) URL.revokeObjectURL(url);
    urls.clear();
    await refresh();
    await sync();
  }

  /** Saca este dispositivo de su código: borra la copia local y empieza con un código nuevo. */
  async function unlink() {
    await sync(); // lo pendiente se sube antes al código actual
    if (state.pending || state.pendingEntries)
      throw new HttpError(0, "Hay cambios sin subir. Conéctate a internet e inténtalo de nuevo.");
    await api("DELETE", "/session");
    await local("reset");
    for (const { url } of urls.values()) URL.revokeObjectURL(url);
    urls.clear();
    state.code = null;
    await refresh();
    await sync();
  }

  /** Cambia el código de sincronización; los dispositivos vinculados siguen funcionando. */
  async function rotateCode() {
    const me = await api("POST", "/session/code");
    if (!me) throw new HttpError(401, "No hay sesión. Recarga la página e inténtalo de nuevo.");
    state.code = me.code;
    await local("setMeta", "code", me.code);
    emit();
    return me.code;
  }

  /** Borra la cuenta en el servidor y la copia de este dispositivo; empieza con un código nuevo vacío. */
  async function deleteAccount() {
    await api("DELETE", "/session/account");
    await local("reset");
    for (const { url } of urls.values()) URL.revokeObjectURL(url);
    urls.clear();
    state.code = null;
    await refresh();
    await sync();
    state.removed = false; // lo ha borrado este dispositivo: no mostrar «se quitó desde otro»
    emit();
  }

  /** Copia de imágenes, mensajes y notas de este dispositivo en un objeto JSON. */
  async function exportData() {
    const months = [];
    for (const r of await local("rows")) {
      const img = r.has_image ? await local("image", r.month) : null;
      months.push({
        month: r.month,
        message: r.message,
        messageUpdatedAt: r.message_updated_at,
        image: img ? { type: img.type, data: toBase64(img.bytes) } : null,
        imageUpdatedAt: r.image_updated_at,
      });
    }
    const entries = (await local("entries")).map((e) => ({
      id: e.id,
      day: e.day,
      time: e.time,
      text: e.text,
      category: e.category,
      repeat: e.repeat ?? null,
      done: !!e.done,
      updatedAt: e.updated_at,
    }));
    return { app: "tinta-viva", version: 1, exportedAt: new Date().toISOString(), months, entries };
  }

  /** Añade los datos de una copia. Gana lo más reciente: no se pisa nada cambiado después.
   *  Devuelve cuántos meses y notas se han traído. */
  async function importData(data) {
    const file = parseBackup(data);
    const rows = new Map((await local("rows")).map((r) => [r.month, r]));
    let months = 0;
    for (const m of file.months) {
      const l = rows.get(m.month);
      let changed = false;
      if (m.messageUpdatedAt > (l?.message_updated_at ?? 0)) {
        await local("setMessage", m.month, m.message, m.messageUpdatedAt, 1);
        changed = true;
      }
      if (m.imageUpdatedAt > (l?.image_updated_at ?? 0)) {
        await local(
          "setImage",
          m.month,
          m.image?.bytes ?? null,
          m.image?.type ?? null,
          m.imageUpdatedAt,
          1,
        );
        changed = true;
      }
      if (changed) months++;
    }
    const known = new Map((await local("entryStamps")).map((e) => [e.id, e.updated_at]));
    let entries = 0;
    for (const e of file.entries)
      if (e.updatedAt > (known.get(e.id) ?? 0)) {
        await local("putEntry", e, 1);
        entries++;
      }
    await refresh();
    sync();
    return { months, entries };
  }

  return {
    unlink,
    rotateCode,
    deleteAccount,
    exportData,
    importData,
    state,
    load,
    sync,
    onChange: (f) => (listeners.add(f), () => listeners.delete(f)),
    imageURL: (m) => urls.get(m)?.url ?? null,
    customMessage: (m) => state.months[m].message,
    message: (m) => state.months[m].message ?? sample[m],
    setImage,
    removeImage,
    setMessage,
    link,
    /** Dispositivos vinculados al código: [{ id, name, createdAt, lastSeen, current }] o null sin sesión. */
    devices: async () => (await api("GET", "/session/devices"))?.devices ?? null,
    /** Quita otro dispositivo del código; devuelve la lista actualizada. */
    removeDevice: async (id) => (await api("DELETE", "/session/devices", { id }))?.devices ?? null,
    /** Notas de un día ("YYYY-MM-DD"), también las que se repiten ese día.
     *  Ordenadas: primero las de todo el día y luego por hora. */
    entriesFor: (day) =>
      [...(state.entries.get(day) ?? []), ...state.recurring.filter((e) => occursOn(e, day))].sort(
        (a, b) => (a.time ?? "").localeCompare(b.time ?? "") || a.updatedAt - b.updatedAt,
      ),
    /** Todas las notas (las repetidas una vez, con su día de inicio). */
    allEntries: () => [...[...state.entries.values()].flat(), ...state.recurring],
    /** Nota nueva. `day` es el día de inicio si se repite. */
    addEntry: (day, time, text, category, repeat = null) =>
      saveEntry({
        id: crypto.randomUUID(),
        day,
        time: time || null,
        text: text.trim().slice(0, MAX_ENTRY),
        category: categoryOf(category).id,
        repeat: repeatOf(repeat)?.id ?? null,
      }),
    /** Cambia una nota (también de día: así se mueve). Conserva si estaba hecha. */
    updateEntry: (id, day, time, text, category, repeat = null) =>
      saveEntry({
        id,
        day,
        time: time || null,
        text: text.trim().slice(0, MAX_ENTRY),
        category: categoryOf(category).id,
        repeat: repeatOf(repeat)?.id ?? null,
        done: !!findEntry(id)?.done,
      }),
    /** Marca o desmarca una nota como hecha. */
    setDone: (id, done) => {
      const e = findEntry(id);
      return e ? saveEntry({ ...e, done: !!done }) : Promise.resolve();
    },
    removeEntry: (id, day) => saveEntry({ id, day, time: null, text: null, deleted: true }),
    /** Deshace un borrado: vuelve a guardar la nota tal como era (más reciente que el borrado). */
    restoreEntry: (entry) => saveEntry({ ...entry, deleted: false }),
    /** Añade varias notas de una vez (importar un .ics). Devuelve cuántas. */
    addEntries: async (list) => {
      let n = 0;
      for (const e of list) {
        const text = String(e.text ?? "").trim().slice(0, MAX_ENTRY);
        if (!text || !validDay(e.day)) continue;
        await local(
          "putEntry",
          {
            id: crypto.randomUUID(),
            day: e.day,
            time: e.time && /^([01]\d|2[0-3]):[0-5]\d$/.test(e.time) ? e.time : null,
            text,
            category: categoryOf(e.category).id,
            repeat: repeatOf(e.repeat)?.id ?? null,
            done: false,
            updatedAt: Date.now(),
          },
          1,
        );
        n++;
      }
      if (n) (await refresh(), sync());
      return n;
    },
  };
}

/** Texto corto con el estado de sincronización. */
export function syncText(state) {
  if (!state.loaded) return "";
  if (state.removed && !state.syncing)
    return "Este dispositivo se quitó de tu código desde otro dispositivo. Ahora tiene un código nuevo.";
  if (!state.persistent && state.online)
    return "Este navegador no permite guardar aquí: tus cambios se guardan solo en tu cuenta.";
  if (state.syncing) return "Sincronizando…";
  if (!state.online)
    return state.pending
      ? `Sin conexión · ${state.pending === 1 ? "1 mes pendiente" : `${state.pending} meses pendientes`} de sincronizar.`
      : state.pendingEntries
        ? "Sin conexión · tus notas se sincronizarán al volver la red."
        : "Sin conexión · usando lo guardado en este dispositivo.";
  return state.pending || state.pendingEntries
    ? "Cambios pendientes de sincronizar…"
    : "Sincronizado con tu código.";
}

/** Service worker del calendario (uso sin conexión e instalación como app). */
export function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  const sw = navigator.serviceWorker;
  let touched = false,
    controlled = !!sw.controller;
  for (const type of ["pointerdown", "keydown", "input"])
    addEventListener(type, () => (touched = true), { capture: true, once: true });

  sw.addEventListener("controllerchange", () => {
    // La primera instalación también cambia el controlador, pero no es una actualización.
    if (!controlled) return void (controlled = true);
    // Si ya se está usando, recargar podría perder una nota o una subida: se avisa.
    if (touched || document.querySelector("dialog[open], .tour")) showUpdateNotice();
    else location.reload();
  });

  addEventListener("load", () =>
    sw
      .register("/calendario-sw.js", { scope: "/calendario" })
      .then((reg) =>
        // La app instalada puede pasar días abierta: se comprueba al volver a ella.
        document.addEventListener("visibilitychange", () => {
          if (!document.hidden) reg.update().catch(() => {});
        }),
      )
      .catch(() => {}),
  );
}

function showUpdateNotice() {
  if (document.querySelector(".update-notice")) return;
  const notice = document.createElement("div"),
    text = document.createElement("span"),
    button = document.createElement("button");
  notice.className = "update-notice";
  notice.setAttribute("role", "status");
  text.textContent = "Hay una versión nueva del calendario.";
  button.type = "button";
  button.textContent = "Actualizar";
  button.addEventListener("click", () => location.reload());
  notice.append(text, button);
  document.body.append(notice);
}
