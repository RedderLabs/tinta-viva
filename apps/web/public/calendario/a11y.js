// Tinta Viva — preferencias de accesibilidad de este dispositivo.
// Script clásico y síncrono en el <head>: aplica las clases antes de pintar (sin parpadeo).
// Se guardan solo en este dispositivo (localStorage), no en la cuenta.
(() => {
  const KEY = "tv-a11y";
  const OPTIONS = ["text", "contrast", "motion", "readable"];
  const read = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
      return Object.fromEntries(OPTIONS.map((o) => [o, saved[o] === true]));
    } catch {
      return Object.fromEntries(OPTIONS.map((o) => [o, false]));
    }
  };
  const apply = (prefs) => {
    for (const o of OPTIONS) document.documentElement.classList.toggle(`a11y-${o}`, prefs[o]);
  };
  apply(read());
  // Otra pestaña cambió las preferencias: se aplican aquí también.
  addEventListener("storage", (e) => e.key === KEY && apply(read()));
  window.tvA11y = {
    OPTIONS,
    get: read,
    set(option, value) {
      const prefs = { ...read(), [option]: Boolean(value) };
      try {
        localStorage.setItem(KEY, JSON.stringify(prefs));
      } catch {}
      apply(prefs);
      return prefs;
    },
  };
})();
