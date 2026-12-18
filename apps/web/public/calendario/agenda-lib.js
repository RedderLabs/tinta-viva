// Tinta Viva — agenda: notas que se repiten, próximos días, búsqueda y exportación .ics.
// Funciones puras (sin DOM ni almacenamiento): las usa calendario.js y se prueban con node --test.

/** Repeticiones de una nota. El id se guarda en la nota y en el servidor. */
export const REPEATS = [
  { id: "weekly", name: "Cada semana" },
  { id: "monthly", name: "Cada mes" },
  { id: "yearly", name: "Cada año" },
];
export const repeatOf = (id) => REPEATS.find((r) => r.id === id) ?? null;

const pad = (n) => String(n).padStart(2, "0");
/** "YYYY-MM-DD" → Date a mediodía UTC (sin problemas de horario de verano). */
export const parseIso = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
};
export const toIso = (date) =>
  `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
export const addDays = (iso, n) => {
  const d = parseIso(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return toIso(d);
};

/** ¿Cae la nota en ese día? Las repetidas, desde su día de inicio. Las mensuales del 31 se saltan
 *  los meses sin 31 y las anuales del 29 de febrero, los años no bisiestos (como en Google Calendar). */
export function occursOn(entry, iso) {
  if (!entry.repeat) return entry.day === iso;
  if (iso < entry.day) return false;
  const [, sm, sd] = entry.day.split("-");
  const [, m, d] = iso.split("-");
  switch (entry.repeat) {
    case "weekly":
      return Math.round((parseIso(iso) - parseIso(entry.day)) / 86400000) % 7 === 0;
    case "monthly":
      return d === sd;
    case "yearly":
      return d === sd && m === sm;
    default:
      return false;
  }
}

/** Próxima vez que ocurre la nota a partir de `fromIso` (incluido), o null (como mucho 4 años). */
export function nextOccurrence(entry, fromIso) {
  if (!entry.repeat) return entry.day >= fromIso ? entry.day : null;
  let iso = entry.day > fromIso ? entry.day : fromIso;
  for (let i = 0; i < 1461; i++, iso = addDays(iso, 1)) if (occursOn(entry, iso)) return iso;
  return null;
}

const byTime = (a, b) => (a.time ?? "").localeCompare(b.time ?? "") || a.updatedAt - b.updatedAt;

/** Notas de los próximos `days` días desde `fromIso`: [{ iso, entries: [...] }], solo días con algo. */
export function upcoming(entries, fromIso, days) {
  const out = [];
  for (let i = 0; i < days; i++) {
    const iso = addDays(fromIso, i);
    const list = entries.filter((e) => occursOn(e, iso)).sort(byTime);
    if (list.length) out.push({ iso, entries: list });
  }
  return out;
}

/** Sin tildes y en minúsculas, para buscar "cancion" y encontrar "Canción". */
const fold = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Busca en el texto de las notas (todas las palabras deben aparecer) y filtra por categoría.
 *  Ordena: primero las que vienen (por fecha), luego las pasadas (de la más reciente a la más antigua). */
export function search(entries, query, category, todayIso) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  const found = entries
    .filter(
      (e) => (!category || e.category === category) && words.every((w) => fold(e.text).includes(w)),
    )
    .map((e) => ({
      entry: e,
      iso: nextOccurrence(e, todayIso) ?? e.day,
      past: !nextOccurrence(e, todayIso),
    }));
  return found.sort((a, b) =>
    a.past !== b.past
      ? a.past - b.past
      : a.past
        ? b.iso.localeCompare(a.iso)
        : a.iso.localeCompare(b.iso) || byTime(a.entry, b.entry),
  );
}

// ---- Exportación .ics (RFC 5545) para Google Calendar, Apple Calendario, Outlook… ----

const icsText = (s) =>
  String(s)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");

/** Parte las líneas en trozos de 75 bytes como pide el formato (sin romper caracteres UTF-8). */
function fold75(line) {
  const enc = new TextEncoder();
  const parts = [];
  let cur = "",
    bytes = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (bytes + n > (parts.length ? 74 : 75)) {
      parts.push(cur);
      cur = "";
      bytes = 0;
    }
    cur += ch;
    bytes += n;
  }
  parts.push(cur);
  return parts.join("\r\n ");
}

const RRULE = { weekly: "FREQ=WEEKLY", monthly: "FREQ=MONTHLY", yearly: "FREQ=YEARLY" };
const stamp = (d) =>
  d
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");

/** Archivo .ics con las notas. Las de todo el día son eventos de día completo; las que tienen
 *  hora duran una hora (en la hora local de quien lo importe). `categoryName(id)` da el nombre. */
export function toICS(entries, categoryName = (id) => id, now = new Date()) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//RedderLabs//Tinta Viva//ES",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Tinta Viva",
  ];
  for (const e of entries) {
    const day = e.day.replace(/-/g, "");
    lines.push("BEGIN:VEVENT", `UID:${e.id}@tinta-viva`, `DTSTAMP:${stamp(now)}`);
    if (e.time) {
      const [h, m] = e.time.split(":").map(Number);
      const end = new Date(Date.UTC(2000, 0, 1, h + 1, m));
      // Una nota a las 23:30 acaba al día siguiente.
      const endDay = h === 23 ? addDays(e.day, 1).replace(/-/g, "") : day;
      lines.push(
        `DTSTART:${day}T${pad(h)}${pad(m)}00`,
        `DTEND:${endDay}T${pad(end.getUTCHours())}${pad(end.getUTCMinutes())}00`,
      );
    } else {
      lines.push(
        `DTSTART;VALUE=DATE:${day}`,
        `DTEND;VALUE=DATE:${addDays(e.day, 1).replace(/-/g, "")}`,
      );
    }
    const [first, ...rest] = e.text.split("\n");
    lines.push(`SUMMARY:${icsText(first.trim() || e.text.trim())}`);
    if (rest.join("\n").trim()) lines.push(`DESCRIPTION:${icsText(e.text)}`);
    if (e.category) lines.push(`CATEGORIES:${icsText(categoryName(e.category))}`);
    if (RRULE[e.repeat]) lines.push(`RRULE:${RRULE[e.repeat]}`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold75).join("\r\n") + "\r\n";
}
