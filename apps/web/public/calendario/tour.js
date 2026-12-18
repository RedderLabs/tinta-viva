// Tour de bienvenida del calendario. Se muestra solo la primera vez (localStorage)
// y se puede repetir desde el botón «Ayuda» de la cabecera.
const KEY = "tinta-viva-tour-v1";
const $ = (s) => document.querySelector(s);

const STEPS = [
  {
    title: "Bienvenida a Tinta Viva",
    text: "Un calendario con tinta hidrocrómica: cada mes esconde una imagen que solo aparece con agua. Te enseñamos lo básico en unos segundos.",
  },
  {
    target: "#window",
    title: "Moja la imagen",
    text: "Toca o frota con el dedo (o el ratón) sobre la imagen. Donde cae el agua la tinta se vuelve transparente y descubre el secreto del mes.",
  },
  {
    target: ".controls",
    title: "Agua y secado",
    text: "«Echar agua» moja toda la imagen de golpe, «Secar ya» la vuelve a cubrir y en «Secado» eliges lo rápido que se evapora.",
  },
  {
    target: ".monthbar",
    title: "Cambia de mes",
    text: "Usa las flechas ‹ › para moverte entre meses. En el ordenador también funcionan las flechas del teclado.",
  },
  {
    target: "#dates",
    title: "Tu agenda",
    text: "Toca cualquier día para ver sus festivos y apuntar notas con hora y categoría. Los días con notas muestran el color de su categoría.",
  },
  {
    target: 'a[href="/calendario/ajustes"]',
    title: "Ajustes",
    text: "Aquí cambias las imágenes y los mensajes ocultos de cada mes y gestionas la sincronización. Puedes repetir este tour cuando quieras desde «Ayuda».",
  },
];

let root,
  spot,
  card,
  index = 0,
  current = null,
  lastFocus = null;

function build() {
  root = document.createElement("div");
  root.className = "tour";
  root.innerHTML = `
    <div class="tour-spot" aria-hidden="true"></div>
    <div class="tour-card" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-text">
      <div aria-live="polite" aria-atomic="true">
        <p class="tour-step" id="tour-step"></p>
        <h2 id="tour-title"></h2>
        <p id="tour-text"></p>
      </div>
      <div class="tour-dots" aria-hidden="true">${STEPS.map(() => "<span></span>").join("")}</div>
      <div class="tour-actions">
        <button type="button" class="tour-skip" data-act="skip">Saltar</button>
        <span></span>
        <button type="button" class="tour-btn" data-act="prev">Atrás</button>
        <button type="button" class="tour-btn primary" data-act="next">Siguiente</button>
      </div>
    </div>`;
  spot = root.querySelector(".tour-spot");
  card = root.querySelector(".tour-card");
  root.addEventListener("click", (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act === "skip") close();
    else if (act === "prev") go(index - 1);
    else if (act === "next") index === STEPS.length - 1 ? close() : go(index + 1);
  });
  root.addEventListener("keydown", onKey);
}

function onKey(e) {
  if (e.key === "Escape") {
    e.preventDefault();
    close();
  } else if (e.key === "ArrowRight") {
    e.preventDefault();
    index === STEPS.length - 1 ? close() : go(index + 1);
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    go(index - 1);
  } else if (e.key === "Tab") {
    // Mantiene el foco dentro de la tarjeta.
    const items = [...card.querySelectorAll("button:not([hidden])")];
    const first = items[0],
      last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
  // Que las flechas no cambien también el mes por debajo.
  e.stopPropagation();
}

function go(i) {
  if (i < 0 || i >= STEPS.length) return;
  index = i;
  const step = STEPS[i];
  current = step.target ? $(step.target) : null;
  root.querySelector("#tour-step").textContent = `Paso ${i + 1} de ${STEPS.length}`;
  root.querySelector("#tour-title").textContent = step.title;
  root.querySelector("#tour-text").textContent = step.text;
  root.querySelectorAll(".tour-dots span").forEach((d, n) => d.classList.toggle("on", n === i));
  root.querySelector('[data-act="prev"]').hidden = i === 0;
  root.querySelector('[data-act="skip"]').hidden = i === STEPS.length - 1;
  root.querySelector('[data-act="next"]').textContent =
    i === 0 ? "Empezar" : i === STEPS.length - 1 ? "¡Listo!" : "Siguiente";
  if (current) current.scrollIntoView({ block: "nearest", behavior: "instant" });
  place();
  root.querySelector('[data-act="next"]').focus({ preventScroll: true });
}

function place() {
  if (!root?.isConnected) return;
  const vw = innerWidth,
    vh = innerHeight,
    pad = 8,
    gap = 14;
  if (!current) {
    root.classList.add("centered");
    spot.style.cssText = `left:${vw / 2}px;top:${vh / 2}px;width:0;height:0`;
    card.style.cssText = "";
    return;
  }
  root.classList.remove("centered");
  const r = current.getBoundingClientRect();
  const s = {
    left: Math.max(4, r.left - pad),
    top: Math.max(4, r.top - pad),
    right: Math.min(vw - 4, r.right + pad),
    bottom: Math.min(vh - 4, r.bottom + pad),
  };
  spot.style.cssText = `left:${s.left}px;top:${s.top}px;width:${s.right - s.left}px;height:${s.bottom - s.top}px`;

  const cw = card.offsetWidth,
    ch = card.offsetHeight;
  const midX = Math.min(Math.max(12, (s.left + s.right) / 2 - cw / 2), vw - cw - 12);
  const midY = Math.min(Math.max(12, (s.top + s.bottom) / 2 - ch / 2), vh - ch - 12);
  let top, left;
  if (s.bottom + gap + ch <= vh - 8) [top, left] = [s.bottom + gap, midX];
  else if (s.top - gap - ch >= 8) [top, left] = [s.top - gap - ch, midX];
  else if (s.right + gap + cw <= vw - 12) [top, left] = [midY, s.right + gap];
  else if (s.left - gap - cw >= 12) [top, left] = [midY, s.left - gap - cw];
  else [top, left] = [vh - ch - 12, midX]; // el objetivo llena la pantalla: tarjeta abajo, encima
  card.style.cssText = `left:${left}px;top:${Math.max(12, top)}px`;
}

export function startTour() {
  if (root?.isConnected) return;
  if (!root) build();
  lastFocus = document.activeElement;
  document.body.append(root);
  document.documentElement.classList.add("touring");
  addEventListener("resize", place);
  addEventListener("scroll", place, true);
  go(0);
}

function close() {
  try {
    localStorage.setItem(KEY, "1");
  } catch {}
  removeEventListener("resize", place);
  removeEventListener("scroll", place, true);
  document.documentElement.classList.remove("touring");
  root.remove();
  lastFocus?.focus?.({ preventScroll: true });
}

function seen() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return true; // sin almacenamiento no podemos recordarlo: mejor no repetirlo en cada visita
  }
}

$("#tour-open")?.addEventListener("click", startTour);

// Primera visita: deja que la demo de las gotas se vea antes de abrir el tour.
// ?tour=1 lo fuerza (útil para probarlo).
const forced = new URLSearchParams(location.search).has("tour");
if (forced || !seen())
  setTimeout(() => !document.querySelector("dialog[open]") && startTour(), forced ? 0 : 1500);
