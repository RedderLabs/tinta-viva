// Contador público de la cabecera: personas que usan el calendario y que lo han instalado.
// Cada navegador se cuenta una sola vez (se recuerda aquí, sin enviar ningún identificador).
// No se muestra hasta que las cifras son dignas de enseñar.
const MIN_USERS = 100;
const MIN_INSTALLS = 100;
// Vista previa solo en desarrollo: http://localhost:3000/calendario?demo-contador
const DEMO =
  location.hostname === "localhost" && new URLSearchParams(location.search).has("demo-contador")
    ? { users: 1240, installs: 412 }
    : null;
const COUNTED = { users: "tinta-viva-contado", installs: "tinta-viva-instalado" };

const store = {
  get: (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return "1"; // sin almacenamiento no podemos evitar duplicados: mejor no contar
    }
  },
  set: (k) => {
    try {
      localStorage.setItem(k, "1");
    } catch {}
  },
};

async function count(metric) {
  if (store.get(COUNTED[metric])) return;
  store.set(COUNTED[metric]); // antes de enviar: dos pestañas a la vez no cuentan doble
  try {
    const res = await fetch("/api/stats", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ metric }),
    });
    if (!res.ok) throw new Error(res.status);
  } catch {
    try {
      localStorage.removeItem(COUNTED[metric]); // sin conexión: se reintenta en la próxima visita
    } catch {}
  }
}

/** 1.240 → «1.000», 8.700 → «8.500», 640 → «600». */
function rounded(n) {
  const step = n < 1000 ? 100 : n < 10000 ? 500 : n < 100000 ? 5000 : 50000;
  // Punto de millares también con 4 cifras («1.000»; toLocaleString no lo pone en español).
  return String(Math.floor(n / step) * step).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

async function show() {
  const el = document.getElementById("stats");
  if (!el) return;
  try {
    let data = DEMO;
    if (!data) {
      const res = await fetch("/api/stats", { credentials: "same-origin" });
      if (!res.ok) return;
      data = await res.json();
    }
    const { users = 0, installs = 0 } = data;
    if (users < MIN_USERS) return;
    const parts = [`<span><strong>+${rounded(users)}</strong> personas</span>`];
    if (installs >= MIN_INSTALLS)
      parts.push(
        `<span class="stats-installs"><strong>+${rounded(installs)}</strong> descargas</span>`,
      );
    el.innerHTML = parts.join('<span class="stats-sep" aria-hidden="true">·</span>');
    el.title =
      `Más de ${rounded(users)} personas usan Tinta Viva` +
      (installs >= MIN_INSTALLS ? ` y más de ${rounded(installs)} lo han instalado` : "");
    el.hidden = false;
  } catch {}
}

const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

if (!DEMO) count("users");
// Android y escritorio avisan al instalar; en iPhone se cuenta al abrir la app desde el icono.
addEventListener("appinstalled", () => count("installs"));
if (installed && !DEMO) count("installs");
show();
