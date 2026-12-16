// SQLite del dispositivo (WASM + OPFS) en un Web Worker.
// Guarda la imagen y el mensaje de cada mes; *_dirty = cambio pendiente de subir a Neon.
import sqlite3InitModule from "./vendor/sqlite/sqlite3.mjs";

const FILE = "/tinta-viva.sqlite3";
const SCHEMA = `
  CREATE TABLE IF NOT EXISTS months (
    month              INTEGER PRIMARY KEY CHECK (month BETWEEN 1 AND 12),
    image              BLOB,
    image_type         TEXT,
    image_updated_at   INTEGER NOT NULL DEFAULT 0,
    image_dirty        INTEGER NOT NULL DEFAULT 0,
    message            TEXT,
    message_updated_at INTEGER NOT NULL DEFAULT 0,
    message_dirty      INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let sqlite3, pool, db;
let persistent = false;
let gate = Promise.resolve(); // se cierra mientras la pestaña está oculta

async function openPersistent() {
  for (let i = 0; i < 20; i++) {
    try {
      pool ??= await sqlite3.installOpfsSAHPoolVfs({
        name: "tinta-viva",
        forceReinitIfPreviouslyFailed: true,
      });
      if (pool.isPaused()) pool.unpauseVfs();
      return new pool.OpfsSAHPoolDb(FILE);
    } catch {
      await sleep(150); // otra página (p. ej. la anterior) aún no ha soltado el archivo
    }
  }
  return null;
}

const ready = (async () => {
  sqlite3 = await sqlite3InitModule();
  db = await openPersistent();
  persistent = !!db;
  // Sin OPFS (o bloqueado por otra ventana): base en memoria, se rellena desde el servidor.
  db ??= new sqlite3.oo1.DB(":memory:");
  db.exec(SCHEMA);
})();

const ops = {
  init: () => ({ persistent }),
  rows: () =>
    db.selectObjects(
      `SELECT month, image_type, image_updated_at, image IS NOT NULL AS has_image, image_dirty,
              message, message_updated_at, message_dirty
       FROM months ORDER BY month`,
    ),
  image: (month) => {
    const row = db.selectObject("SELECT image, image_type FROM months WHERE month = ?", [month]);
    return row?.image ? { bytes: row.image, type: row.image_type } : null;
  },
  setImage: (month, bytes, type, stamp, dirty) =>
    db.exec(
      `INSERT INTO months (month, image, image_type, image_updated_at, image_dirty) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (month) DO UPDATE SET image = excluded.image, image_type = excluded.image_type,
         image_updated_at = excluded.image_updated_at, image_dirty = excluded.image_dirty`,
      { bind: [month, bytes, type, stamp, dirty] },
    ),
  setMessage: (month, message, stamp, dirty) =>
    db.exec(
      `INSERT INTO months (month, message, message_updated_at, message_dirty) VALUES (?, ?, ?, ?)
       ON CONFLICT (month) DO UPDATE SET message = excluded.message,
         message_updated_at = excluded.message_updated_at, message_dirty = excluded.message_dirty`,
      { bind: [month, message, stamp, dirty] },
    ),
  // Solo se limpia si nadie lo ha vuelto a cambiar mientras se subía.
  markClean: (month, kind, stamp) =>
    db.exec(
      kind === "image"
        ? "UPDATE months SET image_dirty = 0 WHERE month = ? AND image_updated_at = ?"
        : "UPDATE months SET message_dirty = 0 WHERE month = ? AND message_updated_at = ?",
      { bind: [month, stamp] },
    ),
  markAllDirty: () =>
    db.exec(
      "UPDATE months SET image_dirty = (image_updated_at > 0), message_dirty = (message_updated_at > 0)",
    ),
  getMeta: (key) => db.selectValue("SELECT value FROM meta WHERE key = ?", [key]) ?? null,
  setMeta: (key, value) =>
    db.exec("INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value", {
      bind: [key, value],
    }),
  reset: () => db.exec("DELETE FROM months; DELETE FROM meta;"),
  // OPFS solo admite una pestaña a la vez: se suelta al ocultarla y se recupera al volver.
  pause: () => {
    if (!persistent || pool.isPaused()) return;
    let release;
    gate = new Promise((r) => (release = r));
    gate.release = release;
    db.close();
    pool.pauseVfs();
  },
  resume: async () => {
    if (!persistent || !pool.isPaused()) return;
    db = await openPersistent();
    if (!db) {
      persistent = false;
      db = new sqlite3.oo1.DB(":memory:");
      db.exec(SCHEMA);
    }
    gate.release?.();
    gate = Promise.resolve();
  },
};

onmessage = async ({ data: { id, op, args } }) => {
  try {
    await ready;
    if (op !== "resume") await gate;
    const result = await ops[op](...args);
    postMessage({ id, result: result === db ? null : (result ?? null) });
  } catch (e) {
    postMessage({ id, error: String(e?.message ?? e) });
  }
};
