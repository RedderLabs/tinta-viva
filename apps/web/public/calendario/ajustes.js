import {
  CATEGORIES as CATS,
  CATEGORY_COLORS,
  createStore,
  DEFAULT_CATEGORIES,
  errorText,
  illustration,
  MAX_CATEGORY_NAME,
  MAX_MESSAGE,
  monthName,
  months,
  registerServiceWorker,
  sample,
  saveCategories,
  syncText,
} from "./data.js";
import { REGIONS, saveRegion, savedRegion } from "./festivos.js";

const $ = (id) => document.getElementById(id);
const store = createStore();
const status = $("gallery-status");
const say = (text) => (status.textContent = text);
const tiles = [];

function buildTile(m) {
  const name = months[m];
  const li = document.createElement("li");
  li.className = "tile";

  const go = document.createElement("a");
  go.className = "thumb";
  go.href = `/calendario?mes=${m + 1}`;
  go.setAttribute("aria-label", `Ver ${name} en el calendario`);

  const row = document.createElement("div");
  row.className = "tile-row";
  const title = document.createElement("span");
  title.className = "tile-name";
  title.textContent = name;

  const pick = document.createElement("label");
  pick.className = "tile-pick";
  const pickText = document.createElement("span");
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    say(`Preparando la imagen de ${monthName(m)}…`);
    try {
      await store.setImage(m, file);
      say(`Imagen de ${monthName(m)} guardada.`);
    } catch (err) {
      say(errorText(err));
    }
  });
  pick.append(pickText, input);

  const del = document.createElement("button");
  del.type = "button";
  del.className = "tile-del";
  del.textContent = "Quitar";
  del.setAttribute("aria-label", `Quitar imagen de ${name}`);
  del.addEventListener("click", async () => {
    try {
      await store.removeImage(m);
      say(`Ilustración de ejemplo restaurada en ${monthName(m)}.`);
      pick.querySelector("input").focus();
    } catch (err) {
      say(errorText(err));
    }
  });
  row.append(title, pick, del);

  const msgId = `msg-${m + 1}`;
  const msgLabel = document.createElement("label");
  msgLabel.className = "tile-label";
  msgLabel.htmlFor = msgId;
  msgLabel.textContent = "Mensaje oculto";
  const msg = document.createElement("input");
  msg.className = "tile-msg";
  msg.id = msgId;
  msg.maxLength = MAX_MESSAGE;
  msg.placeholder = sample[m];
  msg.setAttribute("aria-describedby", `${msgId}-count`);
  const count = document.createElement("span");
  count.className = "tile-count";
  count.id = `${msgId}-count`;
  let timer = 0;
  // Mientras hay texto sin guardar, la tile no se repinta con el valor anterior.
  const save = async () => {
    clearTimeout(timer);
    timer = 0;
    try {
      await store.setMessage(m, msg.value);
      say(`Mensaje de ${monthName(m)} guardado.`);
    } catch (err) {
      say(errorText(err));
    } finally {
      if (!timer) tiles[m].editing = false;
    }
  };
  msg.addEventListener("input", () => {
    tiles[m].editing = true;
    count.textContent = `${msg.value.length} / ${MAX_MESSAGE}`;
    clearTimeout(timer);
    timer = setTimeout(save, 600);
  });
  msg.addEventListener("blur", () => timer && save());

  li.append(go, row, msgLabel, msg, count);
  tiles[m] = { go, pickText, input, del, msg, count, src: undefined, editing: false };
  return li;
}

// Mientras se lee el almacenamiento del dispositivo se muestran skeletons en lugar de
// las ilustraciones de ejemplo (así no parpadean antes de cambiar a tus imágenes).
// Si la carga falla o tarda demasiado, se deja de esperar y se pinta lo que haya.
let waiting = true;
const loading = () => waiting && !store.state.loaded;
const LOADING = Symbol("cargando"); // distinto de cualquier URL y de null (mes sin imagen)

function renderTile(m) {
  const t = tiles[m];
  const busy = loading();
  t.go.classList.toggle("skeleton", busy);
  // Mientras carga no se puede elegir, quitar ni escribir (se pisaría al terminar).
  t.input.disabled = t.msg.disabled = busy;
  if (busy) {
    if (t.src !== LOADING) ((t.src = LOADING), t.go.replaceChildren());
    t.pickText.textContent = "Elegir";
    t.del.hidden = true;
    return;
  }
  const src = store.imageURL(m);
  if (t.src !== src) {
    t.src = src;
    if (src) {
      const img = new Image();
      img.alt = "";
      img.decoding = "async";
      img.src = src;
      t.go.replaceChildren(img);
    } else t.go.innerHTML = illustration(m);
  }
  const label = src ? "Cambiar" : "Elegir";
  t.pickText.textContent = label;
  t.input.setAttribute("aria-label", `${label} imagen de ${months[m]}`);
  t.del.hidden = !src;
  // No pisar lo que el usuario está escribiendo.
  if (document.activeElement !== t.msg && !t.editing) {
    t.msg.value = store.customMessage(m) ?? "";
    t.count.textContent = `${t.msg.value.length} / ${MAX_MESSAGE}`;
  }
}

function render() {
  for (let m = 0; m < 12; m++) renderTile(m);
  $("gallery").setAttribute("aria-busy", String(loading()));
  $("sync-note").textContent = syncText(store.state);
}

$("gallery").append(...months.map((_, m) => buildTile(m)));
store.onChange(render);
render();

registerServiceWorker();
const stopWaiting = () => {
  if (!waiting) return;
  waiting = false;
  render();
};
store.load().catch(stopWaiting);
setTimeout(stopWaiting, 8000);

// ---- Comunidad autónoma (solo este dispositivo): qué festivos regionales se marcan ----
const regionSelect = $("region");
regionSelect.append(
  ...REGIONS.map((r) => {
    const o = document.createElement("option");
    o.value = r.id;
    o.textContent = r.name;
    return o;
  }),
);
regionSelect.value = savedRegion() ?? "";
regionSelect.addEventListener("change", () => {
  saveRegion(regionSelect.value);
  const name = REGIONS.find((r) => r.id === regionSelect.value)?.name;
  $("region-status").textContent = name
    ? `Listo: el calendario marca los festivos de toda España y de ${name}.`
    : "Listo: el calendario marca los festivos de todas las comunidades.";
});

// ---- Categorías: nombre y color en este dispositivo ----
function renderCategories(list) {
  const box = document.getElementById("cats-list");
  box.replaceChildren(
    ...list.map((c, i) => {
      const row = document.createElement("div"),
        dot = document.createElement("span"),
        name = document.createElement("input"),
        color = document.createElement("select"),
        ln = document.createElement("label"),
        lc = document.createElement("label");
      row.className = "cat-row";
      row.dataset.id = c.id;
      dot.className = "cat-dot";
      dot.style.background = c.color;
      dot.setAttribute("aria-hidden", "true");
      name.className = "msg";
      name.id = `cat-name-${i}`;
      name.value = c.name;
      name.maxLength = MAX_CATEGORY_NAME;
      name.autocomplete = "off";
      ln.className = "sr";
      ln.htmlFor = name.id;
      ln.textContent = `Nombre de la categoría ${i + 1}`;
      color.className = "msg cat-color";
      color.id = `cat-color-${i}`;
      lc.className = "sr";
      lc.htmlFor = color.id;
      lc.textContent = `Color de la categoría ${i + 1}`;
      for (const x of CATEGORY_COLORS) {
        const o = document.createElement("option");
        o.value = x.color;
        o.textContent = x.name;
        color.append(o);
      }
      color.value = c.color;
      color.addEventListener("change", () => (dot.style.background = color.value));
      row.append(dot, ln, name, lc, color);
      return row;
    }),
  );
}
renderCategories(CATS);
document.getElementById("cats-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const list = [...document.querySelectorAll("#cats-list .cat-row")].map((row) => ({
    id: row.dataset.id,
    name: row.querySelector("input").value,
    color: row.querySelector("select").value,
  }));
  saveCategories(list);
  document.getElementById("cats-status").textContent = "Guardadas. Se ven así en el calendario y en la agenda.";
});
document.getElementById("cats-reset").addEventListener("click", () => {
  saveCategories(DEFAULT_CATEGORIES);
  renderCategories(DEFAULT_CATEGORIES);
  document.getElementById("cats-status").textContent = "Vuelven a ser las de siempre.";
});
