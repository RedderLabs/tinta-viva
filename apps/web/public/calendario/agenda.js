import { addDays, parseICS, parseIso, search, toICS, upcoming } from "./agenda-lib.js";
import { CATEGORIES, categoryOf, createStore, registerServiceWorker } from "./data.js";
import { REGIONS, REGION_STORAGE_KEY, holidaysFor, savedRegion } from "./festivos.js";

// Página de agenda: próximos días, búsqueda por texto y categoría, y exportación a .ics.
const $ = (id) => document.getElementById(id);
const store = createStore();
const UPCOMING_DAYS = 30;
const q = $("agenda-q"),
  cat = $("agenda-cat"),
  results = $("agenda-results");

cat.append(
  ...CATEGORIES.map((c) => {
    const o = document.createElement("option");
    o.value = c.id;
    o.textContent = c.name;
    return o;
  }),
);

const pad = (n) => String(n).padStart(2, "0");
const notesLabel = (n) => (n === 1 ? "1 nota" : `${n} notas`);
const todayIso = () => {
  const t = new Date();
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
};
const fmt = (withYear) =>
  new Intl.DateTimeFormat("es", {
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(withYear ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });
const longDate = fmt(false),
  longDateYear = fmt(true);
/** "Hoy", "Mañana", "viernes, 25 de diciembre" (con año si no es el actual). */
function dayLabel(iso) {
  const today = todayIso();
  if (iso === today) return "Hoy";
  if (iso === addDays(today, 1)) return "Mañana";
  return (iso.slice(0, 4) === today.slice(0, 4) ? longDate : longDateYear).format(parseIso(iso));
}
/** Cuenta atrás: «quedan 6 días» (desde pasado mañana; hoy y mañana ya lo dice la fecha). */
function countdown(iso) {
  const n = Math.round((parseIso(iso) - parseIso(todayIso())) / 864e5);
  return n >= 2 ? `quedan ${n} días` : "";
}
const repeatName = { weekly: "Cada semana", monthly: "Cada mes", yearly: "Cada año" };
/** Enlace al calendario con ese día abierto. */
const dayHref = (iso) => `/calendario?dia=${iso}`;

function row({ when, allDay, text, meta, color, iso, holiday, done }) {
  const li = document.createElement("li"),
    a = document.createElement("a"),
    w = document.createElement("span"),
    t = document.createElement("span"),
    m = document.createElement("span");
  li.className = "agenda-row" + (holiday ? " holiday-row" : "") + (done ? " done" : "");
  if (color) li.style.setProperty("--cat", color);
  a.className = "agenda-row-btn";
  a.href = dayHref(iso);
  w.className = "agenda-when" + (allDay ? " allday" : "");
  w.textContent = when;
  t.className = "agenda-row-text";
  t.textContent = text;
  m.className = "agenda-row-meta";
  m.textContent = meta;
  a.append(w, t, m);
  li.append(a);
  return li;
}

const noteRow = (entry, iso, showDate) => {
  const c = categoryOf(entry.category);
  return row({
    when: entry.time ?? "Todo el día",
    allDay: !entry.time,
    text: entry.text,
    meta: [
      showDate ? dayLabel(iso) : "",
      showDate ? countdown(iso) : "",
      c.name,
      entry.repeat ? `↻ ${repeatName[entry.repeat]}` : "",
      entry.done ? "✓ Hecha" : "",
    ]
      .filter(Boolean)
      .join(" · "),
    color: c.color,
    iso,
    done: entry.done,
  });
};

function skeletons() {
  results.setAttribute("aria-busy", "true");
  results.replaceChildren(
    ...[0, 1, 2].map(() => {
      const li = document.createElement("li");
      li.className = "agenda-day";
      li.setAttribute("aria-hidden", "true");
      li.innerHTML =
        '<span class="skeleton skeleton-line agenda-skel-day"></span><span class="agenda-row-btn agenda-skel"><span class="skeleton skeleton-line"></span><span class="skeleton skeleton-line agenda-skel-text"></span></span>';
      return li;
    }),
  );
  $("agenda-empty").hidden = true;
}

// Mientras se lee el almacenamiento del dispositivo, skeletons (como mucho 8 s).
let waiting = true;
function render() {
  if (!store.state.loaded && waiting) return skeletons();
  results.setAttribute("aria-busy", "false");
  const query = q.value.trim(),
    category = cat.value || null,
    today = todayIso(),
    notes = store.allEntries(),
    items = [];
  let count = 0;
  if (query) {
    // Búsqueda: una fila por nota (las repetidas, con su próxima fecha).
    $("agenda-eyebrow").textContent = "01 / Buscar";
    $("agenda-heading").textContent = "Resultados";
    const found = search(notes, query, category, today);
    count = found.length;
    if (found.length) {
      const li = document.createElement("li"),
        ol = document.createElement("ol");
      ol.className = "agenda-list";
      ol.append(...found.map(({ entry, iso }) => noteRow(entry, iso, true)));
      li.append(ol);
      items.push(li);
    }
    $("agenda-empty").textContent =
      `No hay notas con «${query}»${category ? ` en ${categoryOf(category).name}` : ""}.`;
  } else {
    // Próximos días: notas (también las repetidas) y, sin filtro de categoría, festivos.
    $("agenda-eyebrow").textContent = "01 / Próximos días";
    $("agenda-heading").textContent = `Próximos ${UPCOMING_DAYS} días`;
    const filtered = category ? notes.filter((e) => e.category === category) : notes;
    const days = new Map(
      upcoming(filtered, today, UPCOMING_DAYS).map((d) => [
        d.iso,
        { notes: d.entries, holidays: [] },
      ]),
    );
    if (!category) {
      const region = savedRegion();
      for (let i = 0; i < UPCOMING_DAYS; i++) {
        const iso = addDays(today, i),
          [y, m, d] = iso.split("-").map(Number),
          hs = holidaysFor(y, m - 1, region).filter((h) => h.day === d);
        if (hs.length) days.set(iso, { notes: days.get(iso)?.notes ?? [], holidays: hs });
      }
    }
    for (const iso of [...days.keys()].sort()) {
      const { notes: dayNotes, holidays } = days.get(iso),
        li = document.createElement("li"),
        h = document.createElement("h3"),
        ol = document.createElement("ol");
      li.className = "agenda-day";
      h.textContent = dayLabel(iso);
      const left = countdown(iso);
      if (left) {
        const s = document.createElement("span");
        s.className = "agenda-countdown";
        s.textContent = ` · ${left}`;
        h.append(s);
      }
      ol.className = "agenda-list";
      for (const hd of holidays)
        ol.append(
          row({ when: "Festivo", allDay: true, text: hd.name, meta: hd.scope, iso, holiday: true }),
        );
      ol.append(...dayNotes.map((e) => noteRow(e, iso, false)));
      count += dayNotes.length;
      li.append(h, ol);
      items.push(li);
    }
    $("agenda-empty").textContent = category
      ? `No tienes notas de ${categoryOf(category).name} en los próximos ${UPCOMING_DAYS} días.`
      : `No tienes nada en los próximos ${UPCOMING_DAYS} días. Toca un día del calendario para añadir una nota.`;
  }
  results.replaceChildren(...items);
  $("agenda-empty").hidden = items.length > 0;
  $("agenda-count").textContent = query
    ? `${count === 1 ? "1 nota encontrada" : `${count} notas encontradas`}.`
    : `${notesLabel(count)} en los próximos ${UPCOMING_DAYS} días.`;
  $("agenda-ics").disabled = notes.length === 0;
  $("agenda-ics-note").textContent ||= notes.length ? "" : "Aún no tienes notas que exportar.";
}

function renderRegion() {
  const region = REGIONS.find((r) => r.id === savedRegion());
  $("region-note").textContent = region
    ? `Se marcan los festivos de toda España y de ${region.name}. Los festivos locales de tu municipio no aparecen.`
    : "Se marcan los festivos de toda España y los de todas las comunidades. Elige la tuya para ver solo los que te tocan.";
}

let searchTimer = 0;
q.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(render, 120);
});
cat.addEventListener("change", render);
$("agenda-ics").addEventListener("click", () => {
  const notes = store.allEntries();
  const blob = new Blob([toICS(notes, (id) => categoryOf(id).name)], { type: "text/calendar" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "tinta-viva-agenda.ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  $("agenda-ics-note").textContent = `${notesLabel(notes.length)} en tinta-viva-agenda.ics.`;
});
$("agenda-import").addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  e.target.value = "";
  const note = $("agenda-import-note");
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) {
    note.textContent = "El archivo es demasiado grande (máximo 5 MB).";
    return;
  }
  try {
    const events = parseICS(await file.text());
    if (!events.length) {
      note.textContent = "No se encontraron eventos en ese archivo.";
      return;
    }
    // No se duplica lo que ya está: mismo día, misma hora y mismo texto.
    const key = (x) => `${x.day}|${x.time ?? ""}|${x.text.trim().toLowerCase()}`;
    const have = new Set(store.allEntries().map(key));
    const fresh = [];
    for (const x of events) if (!have.has(key(x))) (have.add(key(x)), fresh.push(x));
    const n = await store.addEntries(fresh);
    const skipped = events.length - n;
    note.textContent =
      `${n === 1 ? "1 nota importada" : `${n} notas importadas`}.` +
      (skipped ? ` ${skipped === 1 ? "1 ya estaba" : `${skipped} ya estaban`} en tu agenda.` : "");
  } catch {
    note.textContent = "No se pudo leer el archivo. ¿Es un .ics?";
  }
});
// La comunidad se cambia en ajustes (otra pestaña o al volver con «atrás»).
addEventListener("storage", (e) => {
  if (e.key === REGION_STORAGE_KEY) (renderRegion(), render());
});
addEventListener("pageshow", (e) => {
  if (e.persisted) (renderRegion(), render(), store.sync());
});

store.onChange(render);
renderRegion();
skeletons();
registerServiceWorker();
const stopWaiting = () => {
  if (waiting) ((waiting = false), render());
};
store.load().catch(stopWaiting);
setTimeout(stopWaiting, 8000);
