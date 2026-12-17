"use client";

import { useEffect, useState } from "react";

// Contador público de la landing (mismos umbrales y redondeo que public/calendario/stats.js).
// Hasta que las cifras merecen enseñarse no se pinta nada.
const MIN_USERS = 500;
const MIN_INSTALLS = 100;

/** 1.240 → «1.000», 8.700 → «8.500», 640 → «600». */
function rounded(n) {
  const step = n < 1000 ? 100 : n < 10000 ? 500 : n < 100000 ? 5000 : 50000;
  // Punto de millares también con 4 cifras («1.000»; toLocaleString no lo pone en español).
  return String(Math.floor(n / step) * step).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export default function UsageStats() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    // Vista previa solo en desarrollo: http://localhost:3000/?demo-contador
    if (
      location.hostname === "localhost" &&
      new URLSearchParams(location.search).has("demo-contador")
    )
      return setStats({ users: 1240, installs: 412 });
    let alive = true;
    fetch("/api/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => alive && data && setStats(data))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (!stats || stats.users < MIN_USERS) return null;
  const installs = stats.installs >= MIN_INSTALLS;
  return (
    <p className="usage">
      Ya lo usan <strong>+{rounded(stats.users)}</strong> personas
      {installs && (
        <>
          {" "}
          · <strong>+{rounded(stats.installs)}</strong> lo han descargado
        </>
      )}
    </p>
  );
}
