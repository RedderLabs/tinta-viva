"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { createInkMask } from "@tinta-viva/ink";
import DropIcon from "./DropIcon";
import verano from "./verano.webp";

const SECRET = "El mar se guarda el sol.";

/** Celdas de un mes con la semana empezando en lunes. */
function monthCells(year, month) {
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const total = new Date(year, month + 1, 0).getDate();
  const count = Math.ceil((offset + total) / 7) * 7;
  const cells = Array.from({ length: count }, (_, i) => {
    const day = i - offset + 1;
    return { key: i, day: day >= 1 && day <= total ? day : null, weekend: i % 7 >= 5 };
  });
  return { cells, rows: count / 7 };
}

const JULY_2027 = monthCells(2027, 6);

export default function InkDemo() {
  const inkRef = useRef(null);
  const maskRef = useRef(null);
  const statusRef = useRef(null);
  const waterRef = useRef(null);
  const dryRef = useRef(null);

  useEffect(() => {
    const ink = inkRef.current;
    const mask = createInkMask(maskRef.current, {
      onActiveChange: (active) => ink.classList.toggle("active", active),
    });
    const ac = new AbortController();
    const on = (target, type, fn) => target.addEventListener(type, fn, { signal: ac.signal });
    const say = (text) => (statusRef.current.textContent = text);

    let pointer = null;
    let lastTap = -1000;

    const pos = (e) => {
      const r = ink.getBoundingClientRect();
      return {
        x: ((e.clientX - r.left) * mask.width) / r.width,
        y: ((e.clientY - r.top) * mask.height) / r.height,
      };
    };
    const inside = (p) => p.x >= 0 && p.x <= mask.width && p.y >= 0 && p.y <= mask.height;
    const water = () => {
      mask.flood();
      say(`Imagen revelada. Mensaje oculto: ${SECRET}`);
    };

    on(ink, "pointerdown", (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      const p = pos(e);
      pointer = { ...p, id: e.pointerId, inside: true };
      lastTap = performance.now();
      try {
        ink.setPointerCapture(e.pointerId);
      } catch {}
      mask.splash(p.x, p.y);
    });

    on(ink, "pointermove", (e) => {
      if (!pointer || pointer.id !== e.pointerId) return;
      const p = pos(e);
      if (!inside(p)) {
        pointer.inside = false;
        return;
      }
      if (pointer.inside) {
        if (Math.hypot(p.x - pointer.x, p.y - pointer.y) < 3) return;
        mask.trail(pointer.x, pointer.y, p.x, p.y);
      } else mask.trail(p.x, p.y, p.x, p.y);
      Object.assign(pointer, p, { inside: true });
    });

    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      on(ink, type, (e) => {
        if (pointer?.id === e.pointerId) pointer = null;
      });
    }
    on(ink, "contextmenu", (e) => e.preventDefault());
    // Activación por teclado (Enter/Espacio): click sin puntero previo.
    on(ink, "click", (e) => {
      if (e.detail === 0 && performance.now() - lastTap > 220) water();
    });
    on(waterRef.current, "click", water);
    on(dryRef.current, "click", () => {
      pointer = null;
      mask.dry();
      say("Imagen tapada.");
    });

    return () => {
      ac.abort();
      mask.destroy();
    };
  }, []);

  return (
    <div className="demo" role="region" aria-label="Demostración interactiva">
      <div className="demohead">
        <p className="caption">Pruébalo aquí</p>
        <p className="edition">01 / Verano</p>
      </div>
      <div className="card">
        <button
          ref={inkRef}
          className="inkbox"
          type="button"
          aria-label="Revelar la imagen"
          aria-describedby="democopy"
        >
          <Image src={verano} alt="" fill sizes="(max-width: 690px) 40vw, 280px" priority draggable={false} />
          <span className="secret" aria-hidden="true">
            {SECRET}
          </span>
          <canvas ref={maskRef} width="144" height="224" aria-hidden="true" />
          <span className="inkprompt" aria-hidden="true">
            <DropIcon strokeWidth={1.5} />
            Toca aquí
          </span>
        </button>
        <div className="cal" role="group" aria-label="Ejemplo: julio de 2027">
          <div className="caltop">
            <strong>Julio</strong>
            <span>2027</span>
          </div>
          <div className="week" aria-hidden="true">
            {["L", "M", "X", "J", "V", "S", "D"].map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
          <div className="days" style={{ "--rows": JULY_2027.rows }}>
            {JULY_2027.cells.map(({ key, day, weekend }) =>
              day ? (
                <span key={key} className={weekend ? "weekend" : undefined}>
                  {day}
                </span>
              ) : (
                <span key={key} aria-hidden="true" />
              ),
            )}
          </div>
        </div>
      </div>
      <div className="demofooter">
        <p className="democopy" id="democopy">
          Toca o arrastra solo en la imagen.
        </p>
        <div className="tools">
          <button ref={waterRef} type="button">
            Echar agua
          </button>
          <button ref={dryRef} type="button">
            Secar
          </button>
        </div>
      </div>
      <p ref={statusRef} className="sr" role="status" />
    </div>
  );
}
