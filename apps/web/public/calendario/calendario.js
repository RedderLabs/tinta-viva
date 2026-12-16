import { createStore, illustration, months, registerServiceWorker, syncText } from "./data.js";

"use strict";
const $ = (id) => document.getElementById(id),
  zone = $("window"),
  canvas = $("mask"),
  ctx = canvas.getContext("2d"),
  w = canvas.width,
  h = canvas.height;
const moisture = new Float32Array(w * h),
  pixels = ctx.createImageData(w, h),
  reduced = matchMedia("(prefers-reduced-motion: reduce)"),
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
$("speed").addEventListener("change", () => {
  if (reduced.matches && wet) armSteady();
});
reduced.addEventListener("change", () => dry());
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
/** Modal con las fiestas de un día y dónde se celebran. */
function showHoliday(d, list) {
  const dlg = $("fiesta");
  $("fiesta-weekday").textContent = weekdayNames[date(yr, mo, d).getDay()];
  $("fiesta-title").textContent = `${d} de ${months[mo].toLowerCase()} de ${yr}`;
  $("fiesta-list").replaceChildren(
    ...list.map(({ name, scope }) => {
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
  dlg.showModal();
}
// Clic fuera del contenido del modal: se cierra.
$("fiesta").addEventListener("click", (e) => {
  if (e.target === e.currentTarget) e.currentTarget.close();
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
      names = d >= 1 && d <= total ? mapping.get(d) : null,
      el = document.createElement(names ? "button" : "span");
    el.className = "day" + (cell % 7 >= 5 ? " weekend" : "");
    if (d < 1 || d > total) {
      el.setAttribute("aria-hidden", "true");
    } else {
      const today = d === now.getDate() && mo === now.getMonth() && yr === now.getFullYear();
      el.textContent = d;
      el.setAttribute(
        "aria-label",
        `${weekdays[(cell + 1) % 7]} ${d}${names ? ", festivo: " + names.map((n) => n.name).join(", ") : ""}${today ? ", hoy" : ""}`,
      );
      if (names) {
        el.type = "button";
        el.title = names.map((n) => n.name).join(" · ");
        el.classList.add("holiday");
        // Solo festivo en alguna comunidad: se marca con un anillo en vez de relleno.
        if (!names.some((n) => n.scope === ESP)) el.classList.add("regional");
        el.addEventListener("click", () => showHoliday(d, names));
      }
      if (today) {
        el.classList.add("today");
        el.setAttribute("aria-current", "date");
      }
    }
    grid.append(el);
  }
  $("dates").replaceChildren(grid);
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
