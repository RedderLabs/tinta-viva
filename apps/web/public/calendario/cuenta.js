import { createStore, errorText, formatCode, registerServiceWorker, syncText } from "./data.js";

// Página de cuenta: código de sincronización, dispositivos vinculados y borrado de datos.
const $ = (id) => document.getElementById(id);
const store = createStore();

// Mientras se lee el almacenamiento del dispositivo, el código se muestra como skeleton.
let waiting = true;
const loading = () => waiting && !store.state.loaded;

function render() {
  const code = $("code");
  if (!store.state.code && store.state.online && loading()) {
    code.classList.add("is-loading");
    code.innerHTML =
      '<span class="skeleton skeleton-line" aria-hidden="true"></span><span class="sr">Preparando…</span>';
  } else {
    code.classList.remove("is-loading");
    code.textContent = store.state.code ?? (store.state.online ? "Preparando…" : "Sin conexión");
  }
  $("copy").disabled = $("rotate").disabled = !store.state.code;
  $("sync-note").textContent = syncText(store.state);
}

store.onChange(render);
render();

// «Volver» lleva a la página desde la que se llegó (calendario o ajustes); por defecto, al calendario.
try {
  const from = document.referrer && new URL(document.referrer);
  if (from && from.origin === location.origin && from.pathname === "/calendario/ajustes") {
    $("back").href = "/calendario/ajustes";
    $("back").setAttribute("aria-label", "Volver a ajustes");
    $("back-label").textContent = " a ajustes";
  }
} catch {}

$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(store.state.code);
    $("sync-note").textContent = "Código copiado.";
  } catch {
    getSelection().selectAllChildren($("code"));
    $("sync-note").textContent = "Selecciona el código y cópialo.";
  }
});

// ---- Dispositivos vinculados al código ----
const deviceList = $("devices");
const deviceNote = (text) => ($("devices-status").textContent = text);
const dateFmt = new Intl.DateTimeFormat("es", { day: "numeric", month: "short", year: "numeric" });
const relFmt = new Intl.RelativeTimeFormat("es", { numeric: "auto" });

/** "hace 3 horas", "ayer"… (se actualiza como mucho cada hora en el servidor). */
function ago(iso) {
  const mins = (Date.now() - new Date(iso).getTime()) / 60000;
  if (mins < 60) return "en la última hora";
  if (mins < 24 * 60) return relFmt.format(-Math.round(mins / 60), "hour");
  if (mins < 30 * 24 * 60) return relFmt.format(-Math.round(mins / 1440), "day");
  return `el ${dateFmt.format(new Date(iso))}`;
}

function deviceSkeletons() {
  deviceList.setAttribute("aria-busy", "true");
  deviceList.replaceChildren(
    ...[0, 1].map(() => {
      const li = document.createElement("li");
      li.className = "device";
      li.innerHTML =
        '<span class="device-info"><span class="skeleton skeleton-line"></span><span class="skeleton skeleton-line device-sub"></span></span>';
      li.setAttribute("aria-hidden", "true");
      return li;
    }),
  );
}

function renderDevices(list) {
  deviceList.setAttribute("aria-busy", "false");
  deviceList.replaceChildren(
    ...list.map((d) => {
      const li = document.createElement("li");
      li.className = "device";
      const info = document.createElement("span");
      info.className = "device-info";
      const name = document.createElement("strong");
      name.textContent = d.name;
      if (d.current) {
        const tag = document.createElement("span");
        tag.className = "device-tag";
        tag.textContent = "Este dispositivo";
        name.append(" ", tag);
      }
      const sub = document.createElement("span");
      sub.className = "device-sub";
      sub.textContent = `Añadido el ${dateFmt.format(new Date(d.createdAt))}${
        d.current ? "" : ` · usado ${ago(d.lastSeen)}`
      }`;
      info.append(name, sub);
      li.append(info);
      if (!d.current) {
        const del = document.createElement("button");
        del.type = "button";
        del.className = "ctl device-del";
        del.textContent = "Quitar";
        del.setAttribute("aria-label", `Quitar ${d.name} de tu código`);
        del.addEventListener("click", async () => {
          if (!confirm(`¿Quitar «${d.name}»? Dejará de ver y cambiar tu calendario.`)) return;
          del.disabled = true;
          deviceNote("Quitando…");
          try {
            const next = await store.removeDevice(d.id);
            if (next) renderDevices(next);
            deviceNote(`«${d.name}» ya no está vinculado a tu código.`);
          } catch (err) {
            del.disabled = false;
            deviceNote(errorText(err));
          }
        });
        li.append(del);
      } else {
        const out = document.createElement("button");
        out.type = "button";
        out.className = "ctl device-del";
        out.textContent = "Desvincular";
        out.setAttribute("aria-label", "Desvincular este dispositivo de tu código");
        out.addEventListener("click", async () => {
          const code = store.state.code;
          if (
            !confirm(
              `¿Desvincular este dispositivo? Se borrarán de aquí tus imágenes, mensajes y notas, y empezará con un código nuevo.\n\nTodo sigue guardado en ${code}: apúntalo si quieres recuperarlo.`,
            )
          )
            return;
          out.disabled = true;
          deviceNote("Desvinculando…");
          try {
            await store.unlink();
            deviceNote(`Este dispositivo ya no usa ${code}. Ahora tiene un código nuevo.`);
          } catch (err) {
            out.disabled = false;
            deviceNote(errorText(err));
          }
        });
        li.append(out);
      }
      return li;
    }),
  );
}

let devicesFor = null; // código con el que se cargó la lista
async function loadDevices(force = false) {
  const code = store.state.code;
  if (!code || (!force && devicesFor === code)) return;
  devicesFor = code;
  if (!deviceList.children.length) deviceSkeletons();
  try {
    const list = await store.devices();
    if (list) (renderDevices(list), deviceNote(""));
  } catch (err) {
    devicesFor = null;
    deviceList.setAttribute("aria-busy", "false");
    deviceList.replaceChildren();
    deviceNote(errorText(err));
  }
}

deviceSkeletons();
// Se carga en cuanto hay sesión (y de nuevo si cambia el código) y al volver a la página.
store.onChange((s) => !s.syncing && s.online && loadDevices());
document.addEventListener(
  "visibilitychange",
  () => document.visibilityState === "visible" && loadDevices(true),
);

$("rotate").addEventListener("click", async () => {
  const old = store.state.code;
  if (
    !confirm(
      `¿Cambiar tu código?\n\n${old} dejará de servir para vincular dispositivos nuevos. Los que ya aparecen en la lista seguirán funcionando y recibirán el código nuevo.`,
    )
  )
    return;
  const btn = $("rotate");
  btn.disabled = true;
  $("sync-note").textContent = "Cambiando el código…";
  try {
    const code = await store.rotateCode();
    $("sync-note").textContent = `Tu código nuevo es ${code}. El anterior ya no sirve.`;
  } catch (err) {
    $("sync-note").textContent = errorText(err);
  } finally {
    btn.disabled = !store.state.code;
  }
});

$("delete-account").addEventListener("click", async () => {
  const note = $("delete-status");
  const answer = prompt(
    "Se borrarán de tu cuenta y de todos tus dispositivos las imágenes, mensajes y notas, y tu código dejará de existir. No se puede deshacer.\n\nEscribe BORRAR para confirmar.",
  );
  if (answer === null) return;
  if (answer.trim().toUpperCase() !== "BORRAR") {
    note.textContent = "No se ha borrado nada: hay que escribir BORRAR.";
    return;
  }
  const btn = $("delete-account");
  btn.disabled = true;
  note.textContent = "Borrando…";
  try {
    await store.deleteAccount();
    note.textContent =
      "Tus datos se han borrado. Este dispositivo empieza de cero con un código nuevo.";
  } catch (err) {
    note.textContent = errorText(err);
  } finally {
    btn.disabled = false;
  }
});

// El código se escribe sin guiones: se añaden solos y el cursor se queda donde estaba.
$("link-code").addEventListener("input", (e) => {
  const input = e.target;
  const before = input.value;
  const next = formatCode(before);
  if (next === before) return;
  // Cuántas letras o números había antes del cursor (sin contar guiones ni el prefijo TV).
  const typed = before.slice(0, input.selectionStart ?? before.length).toUpperCase();
  const hasPrefix = /^[^A-Z0-9]*T[^A-Z0-9]*V/.test(before.toUpperCase());
  let count =
    typed.replace(/[^A-Z0-9]/g, "").length + (hasPrefix || !next.startsWith("TV") ? 0 : 2);
  let caret = 0;
  while (caret < next.length && count > 0) if (/[A-Z0-9]/.test(next[caret++])) count--;
  input.value = next;
  input.setSelectionRange(caret, caret);
});

$("link-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = $("link-code");
  const note = $("link-status");
  const code = input.value.trim();
  if (
    store.state.code &&
    code.toUpperCase().replace(/[^A-Z0-9]/g, "") === store.state.code.replace(/-/g, "")
  ) {
    note.textContent = "Ese ya es el código de este dispositivo.";
    return;
  }
  note.textContent = "Comprobando el código…";
  try {
    await store.link(code);
    input.value = "";
    note.textContent =
      "Listo: este dispositivo muestra ahora las imágenes y mensajes de ese código.";
  } catch (err) {
    note.textContent = errorText(err);
  }
});

// ---- Copia de seguridad ----
$("export").addEventListener("click", async () => {
  const note = $("backup-status");
  const btn = $("export");
  btn.disabled = true;
  note.textContent = "Preparando la copia…";
  try {
    const data = await store.exportData();
    const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `tinta-viva-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    const images = data.months.filter((m) => m.image).length;
    note.textContent = `Copia descargada: ${images} ${images === 1 ? "imagen" : "imágenes"} y ${data.entries.length} ${data.entries.length === 1 ? "nota" : "notas"}.`;
  } catch {
    note.textContent = "No se pudo preparar la copia. Recarga la página e inténtalo de nuevo.";
  } finally {
    btn.disabled = false;
  }
});

$("import").addEventListener("click", () => $("import-file").click());
$("import-file").addEventListener("change", async (e) => {
  const input = e.target;
  const file = input.files?.[0];
  input.value = ""; // permite volver a elegir el mismo archivo
  if (!file) return;
  const note = $("backup-status");
  note.textContent = "Importando…";
  try {
    let data;
    try {
      data = JSON.parse(await file.text());
    } catch {
      throw new Error("Este archivo no es una copia de Tinta Viva.");
    }
    const { months, entries } = await store.importData(data);
    note.textContent =
      months || entries
        ? `Importado: ${months} ${months === 1 ? "mes" : "meses"} y ${entries} ${entries === 1 ? "nota" : "notas"}. Se sincronizarán con tu código.`
        : "No había nada nuevo: lo de este dispositivo es igual o más reciente.";
  } catch (err) {
    note.textContent = err?.message || "No se pudo importar la copia.";
  }
});

// ---- Accesibilidad (solo este dispositivo; la aplica a11y.js en todas las páginas) ----
const A11Y_LABELS = {
  text: "Texto más grande",
  contrast: "Más contraste",
  motion: "Reducir el movimiento",
  readable: "Letra más legible",
  dark: "Modo oscuro",
};
const prefs = window.tvA11y?.get() ?? {};
for (const input of document.querySelectorAll("[data-a11y]")) {
  const option = input.dataset.a11y;
  input.checked = Boolean(prefs[option]);
  input.addEventListener("change", () => {
    window.tvA11y?.set(option, input.checked);
    $("a11y-status").textContent =
      `${A11Y_LABELS[option]}: ${input.checked ? "activado" : "desactivado"}.`;
  });
}

registerServiceWorker();
const stopWaiting = () => {
  if (!waiting) return;
  waiting = false;
  render();
};
store.load().catch(stopWaiting);
setTimeout(stopWaiting, 8000);
