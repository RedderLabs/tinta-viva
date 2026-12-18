import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// Imagen para compartir (1200×630), generada en el build con las tipografías de la marca.
export const alt = "Tinta Viva — Una gota cambia la imagen";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const font = (pkg, file) =>
  readFile(join(process.cwd(), "node_modules", "@fontsource", pkg, "files", file));

export default async function Image() {
  const [head, body] = await Promise.all([
    font("familjen-grotesk", "familjen-grotesk-latin-700-normal.woff"),
    font("dm-sans", "dm-sans-latin-400-normal.woff"),
  ]);
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#f5f2e9",
        color: "#191e38",
        fontFamily: "DM Sans",
        padding: 72,
        gap: 64,
        alignItems: "center",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 28 }}>
        <div
          style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 34, color: "#2337c6" }}
        >
          <svg width="44" height="44" viewBox="0 0 32 32" fill="none">
            <path
              d="M16 2C13 9 6 14 6 21a10 10 0 0 0 20 0c0-7-7-12-10-19Z"
              stroke="#2337c6"
              strokeWidth="1.9"
            />
          </svg>
          Tinta Viva
        </div>
        <div
          style={{ fontFamily: "Familjen Grotesk", fontSize: 96, lineHeight: 1, letterSpacing: -2 }}
        >
          Una gota cambia la imagen.
        </div>
        <div style={{ fontSize: 34, color: "#525a70", lineHeight: 1.3 }}>
          Calendario de bolsillo con tinta hidrocrómica. Pruébalo en el navegador.
        </div>
      </div>
      <div
        style={{
          display: "flex",
          width: 330,
          height: 440,
          borderRadius: 28,
          background: "#2337c6",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 70,
            top: 90,
            width: 190,
            height: 190,
            borderRadius: 999,
            background: "#ffe086",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 170,
            background: "#357b83",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 70,
            background: "#f1c282",
          }}
        />
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Familjen Grotesk", data: head, weight: 700, style: "normal" },
        { name: "DM Sans", data: body, weight: 400, style: "normal" },
      ],
    },
  );
}
