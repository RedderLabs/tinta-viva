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
  CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);
  CREATE TABLE IF NOT EXISTS entries (
    id         TEXT PRIMARY KEY,
    day        TEXT NOT NULL,
    time       TEXT,
    text       TEXT,
    deleted    INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL,
    dirty      INTEGER NOT NULL DEFAULT 0,
    category   TEXT,
    repeat     TEXT,
    done       INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS entries_day ON entries(day);`;

/** Crea las tablas y añade las columnas nuevas a bases creadas con versiones anteriores. */
function migrate() {
  db.exec(SCHEMA);
  const cols = db.selectValues("SELECT name FROM pragma_table_info('entries')");
  if (!cols.includes("category")) db.exec("ALTER TABLE entries ADD COLUMN category TEXT");
  if (!cols.includes("repeat")) db.exec("ALTER TABLE entries ADD COLUMN repeat TEXT");
  if (!cols.includes("done")) db.exec("ALTER TABLE entries ADD COLUMN done INTEGER NOT NULL DEFAULT 0");
}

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
  migrate();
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
      `UPDATE months SET image_dirty = (image_updated_at > 0), message_dirty = (message_updated_at > 0);
       UPDATE entries SET dirty = 1;`,
    ),
  // Agenda: notas por día ("YYYY-MM-DD"). Las borradas se conservan (deleted = 1) hasta subirlas.
  entries: () =>
    db.selectObjects(
      "SELECT id, day, time, text, category, repeat, done, updated_at FROM entries WHERE NOT deleted ORDER BY day, time",
    ),
  dirtyEntries: () =>
    db.selectObjects(
      "SELECT id, day, time, text, category, repeat, done, deleted, updated_at FROM entries WHERE dirty LIMIT 100",
    ),
  hasDirtyEntries: () => !!db.selectValue("SELECT 1 FROM entries WHERE dirty LIMIT 1"),
  entryStamps: () => db.selectObjects("SELECT id, updated_at, dirty FROM entries"),
  putEntry: (e, dirty) =>
    db.exec(
      `INSERT INTO entries (id, day, time, text, deleted, updated_at, dirty, category, repeat, done)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET day = excluded.day, time = excluded.time, text = excluded.text,
         deleted = excluded.deleted, updated_at = excluded.updated_at, dirty = excluded.dirty,
         category = excluded.category, repeat = excluded.repeat, done = excluded.done`,
      {
        bind: [
          e.id,
          e.day,
          e.time ?? null,
          e.deleted ? null : e.text,
          e.deleted ? 1 : 0,
          e.updatedAt,
          dirty,
          e.deleted ? null : (e.category ?? null),
          e.deleted ? null : (e.repeat ?? null),
          !e.deleted && e.done ? 1 : 0,
        ],
      },
    ),
  markEntryClean: (id, stamp) =>
    db.exec("UPDATE entries SET dirty = 0 WHERE id = ? AND updated_at = ?", { bind: [id, stamp] }),
  getMeta: (key) => db.selectValue("SELECT value FROM meta WHERE key = ?", [key]) ?? null,
  setMeta: (key, value) =>
    db.exec(
      "INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
      {
        bind: [key, value],
      },
    ),
  reset: () => db.exec("DELETE FROM months; DELETE FROM meta; DELETE FROM entries;"),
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
      migrate();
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
