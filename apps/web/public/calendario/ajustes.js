import { createStore, errorText, illustration, MAX_MESSAGE, monthName, months, registerServiceWorker, sample, syncText } from "./data.js";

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
    if (t.src !== LOADING) (t.src = LOADING), t.go.replaceChildren();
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
  const code = $("code");
  if (!store.state.code && store.state.online && loading()) {
    code.classList.add("is-loading");
    code.innerHTML = '<span class="skeleton skeleton-line" aria-hidden="true"></span><span class="sr">Preparando…</span>';
  } else {
    code.classList.remove("is-loading");
    code.textContent = store.state.code ?? (store.state.online ? "Preparando…" : "Sin conexión");
  }
  $("copy").disabled = !store.state.code;
  $("sync-note").textContent = syncText(store.state);
}

$("gallery").append(...months.map((_, m) => buildTile(m)));
store.onChange(render);
render();

$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(store.state.code);
    $("sync-note").textContent = "Código copiado.";
  } catch {
    getSelection().selectAllChildren($("code"));
    $("sync-note").textContent = "Selecciona el código y cópialo.";
  }
});

$("link-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = $("link-code");
  const note = $("link-status");
  const code = input.value.trim();
  if (store.state.code && code.toUpperCase().replace(/[^A-Z0-9]/g, "") === store.state.code.replace(/-/g, "")) {
    note.textContent = "Ese ya es el código de este dispositivo.";
    return;
  }
  note.textContent = "Comprobando el código…";
  try {
    await store.link(code);
    input.value = "";
    note.textContent = "Listo: este dispositivo muestra ahora las imágenes y mensajes de ese código.";
  } catch (err) {
    note.textContent = errorText(err);
  }
});

registerServiceWorker();
const stopWaiting = () => {
  if (!waiting) return;
  waiting = false;
  render();
};
store.load().catch(stopWaiting);
setTimeout(stopWaiting, 8000);
