import {
  CATEGORIES,
  MAX_ENTRY,
  categoryOf,
  createStore,
  illustration,
  months,
  registerServiceWorker,
  syncText,
} from "./data.js";

("use strict");
const $ = (id) => document.getElementById(id),
  zone = $("window"),
  canvas = $("mask"),
  ctx = canvas.getContext("2d"),
  w = canvas.width,
  h = canvas.height;
const moisture = new Float32Array(w * h),
  pixels = ctx.createImageData(w, h),
  motionQuery = matchMedia("(prefers-reduced-motion: reduce)"),
  // Sin animación si lo pide el sistema o la opción «Reducir el movimiento» de la cuenta (a11y.js).
  reduced = {
    get matches() {
      return motionQuery.matches || document.documentElement.classList.contains("a11y-motion");
    },
  },
  rates = { fast: 0.37, normal: 0.18, slow: 0.083 };
let frame = 0,
  last = 0,
  lastInside = 0,
  dots = [],
  gesture = null,
  demo = [],
  steadyTimer = 0,
  wet = false;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
for (let i = 0; i < moisture.length; i++) {
  const grain = ((Math.imul(i + 13, 1597334677) >>> 23) % 7) - 3;
  pixels.data[i * 4] = 244 + grain;
  pixels.data[i * 4 + 1] = 242 + grain;
  pixels.data[i * 4 + 2] = 236 + grain;
}
function paint() {
  let visible = false;
  for (let i = 0; i < moisture.length; i++) {
    const clear = smooth(0.02, 0.74, moisture[i]);
    pixels.data[i * 4 + 3] = Math.round(255 * (1 - clear));
    if (clear > 0.08) visible = true;
  }
  ctx.putImageData(pixels, 0, 0);
  if (wet !== visible) {
    wet = visible;
    zone.classList.toggle("wet", visible);
  }
}
function dab(x, y, r, power = 1) {
  const b = r + 4;
  for (let j = Math.max(0, Math.floor(y - b)); j <= Math.min(h - 1, Math.ceil(y + b)); j++) {
    for (let i = Math.max(0, Math.floor(x - b)); i <= Math.min(w - 1, Math.ceil(x + b)); i++) {
      const dx = i - x,
        dy = j - y,
        a = Math.atan2(dy, dx),
        edge = r * (1 + 0.08 * Math.sin(a * 5 + x * 0.11) + 0.055 * Math.cos(a * 9 + y * 0.17));
      const v = power * (1 - smooth(0.45, 1.06, Math.hypot(dx, dy) / edge));
      const k = j * w + i;
      if (v > moisture[k]) moisture[k] = v;
    }
  }
}
function bloom(x, y, now) {
  if (reduced.matches) {
    dab(x, y, 20);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.4;
      dab(x + 21 * Math.cos(a), y + 21 * Math.sin(a), 3, 0.82);
    }
    paint();
    armSteady();
    return;
  }
  dots.push({ x, y, at: now, phase: Math.random() * Math.PI * 2 });
  wake();
}
function wetAll() {
  stopDemo();
  if (gesture) gesture = null;
  dots = [];
  moisture.fill(1);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      moisture[y * w + x] = 0.81 + 0.19 * smooth(0, 13, Math.min(x, y, w - 1 - x, h - 1 - y));
    }
  paint();
  if (reduced.matches) armSteady();
  else wake();
  $("reveal").textContent = "Mensaje revelado: " + currentMessage();
}
function dry(cancelDemo = true) {
  if (cancelDemo) stopDemo();
  gesture = null;
  dots = [];
  moisture.fill(0);
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
  last = 0;
  lastInside = 0;
  clearTimeout(steadyTimer);
  paint();
  $("reveal").textContent = "";
}
function armSteady() {
  clearTimeout(steadyTimer);
  steadyTimer = setTimeout(() => dry(false), 1000 / rates[$("speed").value]);
}
function tick(now) {
  frame = 0;
  const dt = last ? clamp((now - last) / 1000, 0, 3) : 0;
  last = now;
  let active = false;
  const decay = dt * rates[$("speed").value];
  for (let i = 0; i < moisture.length; i++) {
    const v = moisture[i];
    if (v > 0) {
      moisture[i] = Math.max(0, v - decay * (1.24 - 0.51 * v));
      active ||= moisture[i] > 0;
    }
  }
  for (const d of dots) {
    const t = clamp((now - d.at) / 780),
      f = 1 - (1 - t) ** 2,
      r = 4 + 17 * f;
    dab(d.x, d.y, r);
    for (let j = 0; j < 4; j++) {
      const a = d.phase + j * 1.58,
        s = (r + 2 + j * 1.1) * (0.75 + 0.25 * f);
      dab(d.x + Math.cos(a) * s, d.y + Math.sin(a) * s, 1 + 3 * f, 0.55 + 0.29 * f);
    }
  }
  dots = dots.filter((d) => now - d.at < 780);
  if (gesture && gesture.inside && !gesture.drag && now - gesture.at > 270) {
    const elapsed = (now - gesture.at) / 1000;
    dab(gesture.x, gesture.y, 9 + Math.min(53, (elapsed - 0.27) * 12));
  }
  paint();
  if (active || dots.length || gesture) wake();
  else {
    last = 0;
    $("reveal").textContent = "";
  }
}
function wake() {
  if (!frame) frame = requestAnimationFrame(tick);
}
function stopDemo() {
  demo.forEach(clearTimeout);
  demo = [];
}
function position(e) {
  const b = zone.getBoundingClientRect();
  return { x: ((e.clientX - b.left) / b.width) * w, y: ((e.clientY - b.top) / b.height) * h };
}
const inside = (p) => p.x >= 0 && p.x < w && p.y >= 0 && p.y < h;
zone.addEventListener("pointerdown", (e) => {
  if (gesture || !e.isPrimary || e.button !== 0) return;
  stopDemo();
  const p = position(e);
  if (!inside(p)) return;
  const now = performance.now();
  gesture = { ...p, startX: p.x, startY: p.y, id: e.pointerId, at: now, inside: true, drag: false };
  lastInside = now;
  try {
    zone.setPointerCapture(e.pointerId);
  } catch {}
  bloom(p.x, p.y, now);
});
zone.addEventListener("pointermove", (e) => {
  if (!gesture || e.pointerId !== gesture.id) return;
  const p = position(e),
    g = gesture;
  if (!inside(p)) {
    g.inside = false;
    return;
  }
  const dx = p.x - g.x,
    dy = p.y - g.y;
  if (!g.drag && Math.hypot(p.x - g.startX, p.y - g.startY) < 2.8) {
    g.inside = true;
    return;
  }
  g.drag = true;
  if (g.inside) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 3));
    for (let k = 1; k <= n; k++) dab(g.x + (dx * k) / n, g.y + (dy * k) / n, 10);
  } else dab(p.x, p.y, 10);
  Object.assign(g, p, { inside: true });
  if (reduced.matches) {
    paint();
    armSteady();
  } else wake();
});
function end(e) {
  if (gesture?.id === e.pointerId) gesture = null;
}
for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
  zone.addEventListener(event, end);
zone.addEventListener("click", (e) => {
  if (e.detail === 0 && !(performance.now() - lastInside < 180 && lastInside)) wetAll();
});
zone.addEventListener("contextmenu", (e) => e.preventDefault());
$("water").addEventListener("click", wetAll);
$("dry").addEventListener("click", () => dry());
// Secado: «Lento» la primera vez; después se recuerda lo que elija el usuario.
const SPEED_KEY = "tinta-viva-secado";
try {
  const saved = localStorage.getItem(SPEED_KEY);
  if (saved && saved in rates) $("speed").value = saved;
} catch {}
$("speed").addEventListener("change", () => {
  try {
    localStorage.setItem(SPEED_KEY, $("speed").value);
  } catch {}
  if (reduced.matches && wet) armSteady();
});
motionQuery.addEventListener("change", () => dry());
// La opción de accesibilidad puede cambiar desde otra pestaña (a11y.js cambia la clase de <html>).
let motionClass = reduced.matches;
new MutationObserver(() => {
  if (reduced.matches !== motionClass) (motionClass = reduced.matches), dry();
}).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
const now = new Date(),
  weekdays = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
let yr = now.getFullYear(),
  mo = now.getMonth();
// [mes (0-11), día, nombre, ámbito]. Ámbito: "Toda España" o las comunidades donde es festivo.
// Fechas de referencia: cada año el BOE y las comunidades pueden trasladar alguno.
const ESP = "Toda España";
const fixed = [
  [0, 1, "Año Nuevo", ESP],
  [0, 6, "Epifanía del Señor (Reyes)", ESP],
  [1, 28, "Día de Andalucía", "Andalucía"],
  [2, 1, "Día de las Illes Balears", "Illes Balears"],
  [3, 23, "Día de Aragón (San Jorge)", "Aragón"],
  [3, 23, "Día de Castilla y León", "Castilla y León"],
  [4, 1, "Fiesta del Trabajo", ESP],
  [4, 2, "Día de la Comunidad de Madrid", "Comunidad de Madrid"],
  [4, 17, "Día de las Letras Gallegas", "Galicia"],
  [4, 30, "Día de Canarias", "Canarias"],
  [4, 31, "Día de Castilla-La Mancha", "Castilla-La Mancha"],
  [5, 9, "Día de la Región de Murcia", "Región de Murcia"],
  [5, 9, "Día de La Rioja", "La Rioja"],
  [5, 24, "San Juan", "Cataluña"],
  [6, 25, "Santiago Apóstol · Día Nacional de Galicia", "Galicia"],
  [7, 15, "Asunción de la Virgen", ESP],
  [8, 8, "Día de Asturias", "Principado de Asturias"],
  [8, 8, "Día de Extremadura", "Extremadura"],
  [8, 11, "Diada Nacional de Cataluña", "Cataluña"],
  [8, 15, "La Bien Aparecida", "Cantabria"],
  [9, 9, "Día de la Comunitat Valenciana", "Comunitat Valenciana"],
  [9, 12, "Fiesta Nacional de España", ESP],
  [10, 1, "Todos los Santos", ESP],
  [11, 6, "Día de la Constitución", ESP],
  [11, 8, "Inmaculada Concepción", ESP],
  [11, 25, "Navidad", ESP],
  [11, 26, "San Esteban", "Cataluña"],
];
function pascua(y) {
  const a = y % 19,
    b = Math.floor(y / 100),
    c = y % 100,
    d = Math.floor(b / 4),
    e = b % 4,
    f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3),
    j = (19 * a + b - d - g + 15) % 30,
    i = Math.floor(c / 4),
    k = c % 4,
    l = (32 + 2 * e + 2 * i - j - k) % 7,
    m = Math.floor((a + 11 * j + 22 * l) / 451),
    n = j + l - 7 * m + 114;
  return date(y, Math.floor(n / 31) - 1, (n % 31) + 1);
}
function date(y, m, d) {
  const v = new Date(0);
  v.setHours(12, 0, 0, 0);
  v.setFullYear(y, m, d);
  return v;
}
function holidays(y, m) {
  const easter = pascua(y);
  const movable = [
    [-3, "Jueves Santo", "Todas las comunidades salvo Cataluña y la Comunitat Valenciana"],
    [-2, "Viernes Santo", ESP],
    [1, "Lunes de Pascua", "Cataluña, Comunitat Valenciana, Navarra y País Vasco"],
  ].map(([off, name, scope]) => {
    const d = date(y, easter.getMonth(), easter.getDate() + off);
    return [d.getMonth(), d.getDate(), name, scope];
  });
  return [...fixed, ...movable].filter((x) => x[0] === m).sort((a, b) => a[1] - b[1]);
}
const dayMap = (list) =>
  list.reduce(
    (map, [, d, name, scope]) => map.set(d, [...(map.get(d) || []), { name, scope }]),
    new Map(),
  );
const weekdayNames = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const pad = (n) => String(n).padStart(2, "0");
/** "YYYY-MM-DD" de un día del mes que se está viendo. */
const isoDay = (d) => `${yr}-${pad(mo + 1)}-${pad(d)}`;
const notesLabel = (n) => (n === 1 ? "1 nota" : `${n} notas`);

// ---------------------------------------------------------------------------
// Modal del día: festivos (si los hay) + agenda con notas por día u hora.
// ---------------------------------------------------------------------------
const dlg = $("dia"),
  form = $("entry-form"),
  timeInput = $("entry-time"),
  textInput = $("entry-text");
let openDay = null, // { d, iso }
  editing = null, // id de la nota que se está editando
  confirming = null, // id de la nota con el borrado pendiente de confirmar
  confirmTimer = 0;

// Selector de categoría: una muestra de color por categoría (radio).
$("entry-cats").append(
  ...CATEGORIES.map((c, i) => {
    const label = document.createElement("label"),
      input = document.createElement("input"),
      swatch = document.createElement("span");
    input.type = "radio";
    input.name = "category";
    input.value = c.id;
    input.defaultChecked = i === 0;
    swatch.className = "cat-dot";
    label.style.setProperty("--cat", c.color);
    label.className = "agenda-cat";
    label.append(input, swatch, c.name);
    return label;
  }),
);
const selectedCategory = () => form.elements.category.value || CATEGORIES[0].id;
const setCategory = (id) => (form.elements.category.value = categoryOf(id).id);

function resetForm() {
  editing = null;
  form.reset();
  $("entry-form-title").textContent = "Nueva nota";
  $("entry-save").textContent = "Añadir nota";
  $("entry-cancel").hidden = true;
  $("entry-error").textContent = "";
  updateCount();
}
function updateCount() {
  const left = MAX_ENTRY - textInput.value.length;
  $("entry-count").textContent = left <= 60 ? `Quedan ${left} caracteres` : "";
}

function renderEntries() {
  if (!openDay) return;
  const list = store.entriesFor(openDay.iso);
  $("dia-empty").hidden = list.length > 0;
  $("dia-entries").replaceChildren(
    ...list.map((entry) => {
      const li = document.createElement("li"),
        when = document.createElement("span"),
        text = document.createElement("p"),
        tools = document.createElement("div"),
        edit = document.createElement("button"),
        del = document.createElement("button");
      li.className = "agenda-item" + (entry.id === editing ? " editing" : "");
      li.dataset.id = entry.id;
      when.className = "agenda-when" + (entry.time ? "" : " allday");
      when.textContent = entry.time ?? "Todo el día";
      const cat = categoryOf(entry.category),
        chip = document.createElement("span");
      li.style.setProperty("--cat", cat.color);
      chip.className = "agenda-chip";
      chip.textContent = cat.name;
      text.className = "agenda-text";
      text.textContent = entry.text;
      tools.className = "agenda-tools";
      edit.type = del.type = "button";
      edit.textContent = "Editar";
      edit.setAttribute("aria-label", `Editar nota: ${entry.text.slice(0, 40)}`);
      edit.addEventListener("click", () => {
        editing = entry.id;
        timeInput.value = entry.time ?? "";
        textInput.value = entry.text;
        setCategory(entry.category);
        $("entry-form-title").textContent = "Editar nota";
        $("entry-save").textContent = "Guardar cambios";
        $("entry-cancel").hidden = false;
        $("entry-error").textContent = "";
        updateCount();
        renderEntries();
        textInput.focus();
      });
      del.textContent = "Borrar";
      del.className = "danger";
      del.setAttribute("aria-label", `Borrar nota: ${entry.text.slice(0, 40)}`);
      // Dos pasos para no borrar por accidente: «Borrar» → «¿Seguro?». El estado sobrevive al repintado.
      if (confirming === entry.id) {
        del.dataset.confirm = "1";
        del.textContent = "¿Seguro?";
      }
      del.addEventListener("click", async () => {
        if (confirming !== entry.id) {
          confirming = entry.id;
          clearTimeout(confirmTimer);
          confirmTimer = setTimeout(() => {
            confirming = null;
            renderEntries();
          }, 3000);
          renderEntries();
          $("dia-entries").querySelector(`[data-id="${entry.id}"] .danger`)?.focus();
          return;
        }
        confirming = null;
        clearTimeout(confirmTimer);
        if (editing === entry.id) resetForm();
        await store.removeEntry(entry.id, entry.day);
        textInput.focus();
      });
      tools.append(chip, edit, del);
      li.append(when, text, tools);
      return li;
    }),
  );
}

/** Abre el modal de un día con sus festivos y su agenda. */
function showDay(d, holidaysOfDay) {
  openDay = { d, iso: isoDay(d) };
  $("dia-weekday").textContent = weekdayNames[date(yr, mo, d).getDay()];
  $("dia-title").textContent = `${d} de ${months[mo].toLowerCase()} de ${yr}`;
  $("dia-holidays").hidden = !holidaysOfDay;
  $("fiesta-list").replaceChildren(
    ...(holidaysOfDay ?? []).map(({ name, scope }) => {
      const li = document.createElement("li"),
        b = document.createElement("strong"),
        s = document.createElement("span");
      b.textContent = name;
      s.textContent = scope;
      s.className = scope === ESP ? "scope national" : "scope";
      li.append(b, s);
      return li;
    }),
  );
  resetForm();
  renderEntries();
  dlg.showModal();
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = textInput.value.trim();
  if (!text) {
    $("entry-error").textContent = "Escribe algo en la nota.";
    textInput.focus();
    return;
  }
  const time = timeInput.value || null,
    category = selectedCategory(),
    id = editing,
    { iso } = openDay;
  // Se vacía ya (no al terminar de guardar) para no borrar lo que se empiece a escribir mientras tanto.
  resetForm();
  textInput.focus();
  try {
    if (id) await store.updateEntry(id, iso, time, text, category);
    else await store.addEntry(iso, time, text, category);
    renderEntries();
  } catch {
    if (!textInput.value) {
      editing = id;
      if (id) $("entry-save").textContent = "Guardar cambios";
      timeInput.value = time ?? "";
      textInput.value = text;
      setCategory(category);
    }
    $("entry-error").textContent = "No se pudo guardar la nota. Inténtalo de nuevo.";
  }
});
textInput.addEventListener("input", () => {
  $("entry-error").textContent = "";
  updateCount();
});
// Ctrl/Cmd + Intro guarda desde el cuadro de texto.
textInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) form.requestSubmit();
});
$("entry-allday").addEventListener("click", () => {
  timeInput.value = "";
  textInput.focus();
});
$("entry-cancel").addEventListener("click", () => {
  resetForm();
  renderEntries();
  textInput.focus();
});
// Clic fuera del contenido del modal: se cierra.
dlg.addEventListener("click", (e) => {
  if (e.target === e.currentTarget) dlg.close();
});
dlg.addEventListener("close", () => {
  const d = openDay?.d;
  openDay = null;
  confirming = null;
  resetForm();
  // El calendario se vuelve a pintar mientras el modal está abierto: se devuelve el foco al día.
  document.querySelector(`#dates [data-day="${d}"]`)?.focus();
});

function renderCalendar() {
  const items = holidays(yr, mo),
    mapping = dayMap(items),
    first = (date(yr, mo, 1).getDay() + 6) % 7,
    total = date(yr, mo + 1, 0).getDate();
  $("month").textContent = months[mo];
  $("year").textContent = yr;
  const grid = document.createDocumentFragment();
  for (let cell = 0; cell < 42; cell++) {
    const d = cell - first + 1,
      inMonth = d >= 1 && d <= total,
      names = inMonth ? mapping.get(d) : null,
      el = document.createElement(inMonth ? "button" : "span");
    el.className = "day" + (cell % 7 >= 5 ? " weekend" : "");
    if (!inMonth) {
      el.setAttribute("aria-hidden", "true");
    } else {
      const today = d === now.getDate() && mo === now.getMonth() && yr === now.getFullYear(),
        dayNotes = store.entriesFor(isoDay(d)),
        notes = dayNotes.length;
      el.type = "button";
      el.dataset.day = d;
      el.textContent = d;
      el.setAttribute(
        "aria-label",
        `${weekdays[(cell + 1) % 7]} ${d}${names ? ", festivo: " + names.map((n) => n.name).join(", ") : ""}${notes ? ", " + notesLabel(notes) : ""}${today ? ", hoy" : ""}. Abrir agenda`,
      );
      el.title = [...(names ?? []).map((n) => n.name), notes ? notesLabel(notes) : ""]
        .filter(Boolean)
        .join(" · ");
      if (notes) {
        // Un punto por categoría presente (máximo 3), con el color de cada una.
        const dots = document.createElement("span");
        dots.className = "day-dots";
        dots.setAttribute("aria-hidden", "true");
        for (const id of [...new Set(dayNotes.map((n) => n.category))].slice(0, 3)) {
          const dot = document.createElement("i");
          dot.style.setProperty("--cat", categoryOf(id).color);
          dots.append(dot);
        }
        el.append(dots);
        el.classList.add("has-notes");
      }
      if (names) {
        el.classList.add("holiday");
        // Solo festivo en alguna comunidad: se marca con un anillo en vez de relleno.
        if (!names.some((n) => n.scope === ESP)) el.classList.add("regional");
      }
      el.addEventListener("click", () => showDay(d, names));
      if (today) {
        el.classList.add("today");
        el.setAttribute("aria-current", "date");
      }
    }
    grid.append(el);
  }
  // Al repintar (p. ej. tras sincronizar) se conserva el foco del teclado en el mismo día.
  const focused = document.activeElement?.closest?.("#dates [data-day]")?.dataset.day;
  $("dates").replaceChildren(grid);
  if (focused) $("dates").querySelector(`[data-day="${focused}"]`)?.focus();
}

// ---------------------------------------------------------------------------
// Imagen y mensaje del mes: vienen de la cuenta del usuario (ver data.js).
// ---------------------------------------------------------------------------
const store = createStore();
const currentMessage = () => store.message(mo);

function renderImage() {
  const src = store.imageURL(mo),
    art = $("art");
  if (src) {
    if (art.firstElementChild?.getAttribute?.("src") === src) return;
    const img = new Image();
    img.alt = "";
    img.decoding = "async";
    img.src = src;
    art.replaceChildren(img);
  } else art.innerHTML = illustration(mo);
}
function renderMessage() {
  $("secret").textContent = currentMessage();
}
function move(step) {
  const d = date(yr, mo + step, 1);
  yr = d.getFullYear();
  mo = d.getMonth();
  dry();
  renderCalendar();
  renderImage();
  renderMessage();
  const url = new URL(location.href);
  url.searchParams.set("mes", mo + 1);
  history.replaceState(null, "", url);
}
$("prev").addEventListener("click", () => move(-1));
$("next").addEventListener("click", () => move(1));
window.addEventListener("keydown", (e) => {
  if (
    e.defaultPrevented ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    e.shiftKey ||
    dlg.open ||
    e.target.closest?.("input,select,textarea,[contenteditable]")
  )
    return;
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    move(e.key === "ArrowLeft" ? -1 : 1);
  }
});

// ?mes=1..12 abre directamente ese mes (lo usa la página de ajustes).
const requested = Number(new URLSearchParams(location.search).get("mes"));
if (Number.isInteger(requested) && requested >= 1 && requested <= 12) mo = requested - 1;

store.onChange((state) => {
  renderImage();
  renderMessage();
  renderCalendar(); // puntos de los días con notas
  renderEntries(); // si el modal está abierto
  const note = $("sync-note");
  if (note) note.textContent = syncText(state);
});
// Al volver de ajustes (o de otra pestaña) se recogen los cambios.
// Al volver desde ajustes con el botón atrás (caché del navegador) se recogen los cambios.
addEventListener("pageshow", (e) => e.persisted && store.sync());

renderCalendar();
renderImage();
renderMessage();
paint();
registerServiceWorker();
store.load();
if (!reduced.matches)
  demo = [
    [23, 29],
    [64, 60],
    [37, 92],
  ].map(([x, y], i) => setTimeout(() => bloom(x, y, performance.now()), 480 + 250 * i));
