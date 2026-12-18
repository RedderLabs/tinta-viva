import "server-only";
import { neon } from "@neondatabase/serverless";

// Neon (PostgreSQL) es la copia de respaldo con la que se sincronizan los SQLite de cada dispositivo.
// La conexión se crea en la primera consulta: así el build no necesita DATABASE_URL.
function client() {
  if (!process.env.DATABASE_URL)
    throw new Error(
      "Falta DATABASE_URL (cadena de conexión de Neon). Copia .env.example a .env.local.",
    );
  return (globalThis.__tintaVivaSql ??= neon(process.env.DATABASE_URL));
}

/** Igual que el cliente de Neon: sql`...` y sql.query(texto, valores). */
export const sql = Object.assign((...args) => client()(...args), {
  query: (...args) => client().query(...args),
});

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS tv_users (
     id         uuid PRIMARY KEY,
     sync_code  text NOT NULL UNIQUE,
     created_at timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS tv_sessions (
     token_hash text PRIMARY KEY,
     user_id    uuid NOT NULL REFERENCES tv_users(id) ON DELETE CASCADE,
     created_at timestamptz NOT NULL DEFAULT now(),
     last_seen  timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS tv_sessions_user ON tv_sessions(user_id)`,
  // Cada sesión es un dispositivo vinculado al código: id público (para poder quitarlo),
  // nombre legible ("Chrome en Android") y marca de quitado desde otro dispositivo.
  `ALTER TABLE tv_sessions ADD COLUMN IF NOT EXISTS id uuid NOT NULL DEFAULT gen_random_uuid()`,
  `CREATE UNIQUE INDEX IF NOT EXISTS tv_sessions_id ON tv_sessions(id)`,
  `ALTER TABLE tv_sessions ADD COLUMN IF NOT EXISTS device text`,
  `ALTER TABLE tv_sessions ADD COLUMN IF NOT EXISTS revoked_at timestamptz`,
  // Cuenta borrada: sin datos ni código; se guarda un tiempo para que sus dispositivos se enteren.
  `ALTER TABLE tv_users ADD COLUMN IF NOT EXISTS deleted_at timestamptz`,
  // Marcas de tiempo en ms (las pone el dispositivo): gana el cambio más reciente.
  // image NULL con image_updated_at > 0 = imagen borrada.
  `CREATE TABLE IF NOT EXISTS tv_months (
     user_id            uuid NOT NULL REFERENCES tv_users(id) ON DELETE CASCADE,
     month              smallint NOT NULL CHECK (month BETWEEN 1 AND 12),
     image              bytea,
     image_type         text,
     image_updated_at   bigint NOT NULL DEFAULT 0,
     message            text,
     message_updated_at bigint NOT NULL DEFAULT 0,
     PRIMARY KEY (user_id, month)
   )`,
  // Agenda (dietario): notas por día. El id lo genera el dispositivo (UUID).
  // deleted = true y text NULL = nota borrada (se guarda para que el borrado llegue a los demás dispositivos).
  `CREATE TABLE IF NOT EXISTS tv_entries (
     user_id    uuid NOT NULL REFERENCES tv_users(id) ON DELETE CASCADE,
     id         uuid NOT NULL,
     day        date NOT NULL,
     time       text,
     text       text,
     deleted    boolean NOT NULL DEFAULT false,
     updated_at bigint NOT NULL,
     PRIMARY KEY (user_id, id)
   )`,
  // Categoría (color) de la nota: personal, trabajo, familia, salud, ocio o importante.
  `ALTER TABLE tv_entries ADD COLUMN IF NOT EXISTS category text`,
  // Cuándo la recibió el servidor (ms): los dispositivos bajan solo lo recibido desde su última sincronización.
  `ALTER TABLE tv_entries ADD COLUMN IF NOT EXISTS synced_at bigint NOT NULL DEFAULT 0`,
  `CREATE INDEX IF NOT EXISTS tv_entries_synced ON tv_entries(user_id, synced_at)`,
  // Repetición de la nota: weekly, monthly, yearly o NULL (no se repite).
  `ALTER TABLE tv_entries ADD COLUMN IF NOT EXISTS repeat text`,
  `ALTER TABLE tv_entries ADD COLUMN IF NOT EXISTS done boolean NOT NULL DEFAULT false`,
  // Contadores públicos y anónimos: personas que usan el calendario y que lo han instalado.
  `CREATE TABLE IF NOT EXISTS tv_stats (
     metric text PRIMARY KEY,
     value  bigint NOT NULL DEFAULT 0
   )`,
  `INSERT INTO tv_stats (metric) VALUES ('users'), ('installs') ON CONFLICT DO NOTHING`,
  // Límite de intentos (crear sesión, probar códigos…). key = HMAC de «tipo:IP», nunca la IP.
  `CREATE TABLE IF NOT EXISTS tv_rate (
     key      text PRIMARY KEY,
     count    integer NOT NULL,
     reset_at timestamptz NOT NULL
   )`,
];

/** Crea las tablas si no existen (una vez por proceso). */
export function ready() {
  return (globalThis.__tintaVivaSchema ??= (async () => {
    for (const statement of SCHEMA) await sql.query(statement);
  })().catch((e) => {
    globalThis.__tintaVivaSchema = null;
    throw e;
  }));
}
