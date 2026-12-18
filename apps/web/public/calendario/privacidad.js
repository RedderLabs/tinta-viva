import { registerServiceWorker } from "./data.js";

// «Volver» lleva a la página del calendario desde la que se llegó; por defecto, al calendario.
const BACK = {
  "/calendario/ajustes": " a ajustes",
  "/calendario/cuenta": " a tu cuenta",
};
try {
  const from = document.referrer && new URL(document.referrer);
  const label = from && from.origin === location.origin && BACK[from.pathname];
  if (label) {
    const back = document.getElementById("back");
    back.href = from.pathname;
    back.setAttribute("aria-label", `Volver${label}`);
    document.getElementById("back-label").textContent = label;
  }
} catch {}

registerServiceWorker();
