import assert from "node:assert/strict";
import { test } from "node:test";
import { parseBackup } from "../public/calendario/data.js";

const ID = "3f2b8c1e-9a4d-4e7b-8c2a-1d5e6f7a8b9c";
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]).toString("base64");
const base = (extra = {}) => ({ app: "tinta-viva", version: 1, months: [], entries: [], ...extra });

test("rechaza archivos que no son una copia de Tinta Viva", () => {
  assert.throws(() => parseBackup(null), /no es una copia/);
  assert.throws(() => parseBackup({ app: "otra", version: 1 }), /no es una copia/);
  assert.throws(() => parseBackup({ app: "tinta-viva", version: 2 }), /no es una copia/);
});

test("lee meses: mensaje, imagen válida y marcas de tiempo", () => {
  const { months } = parseBackup(
    base({
      months: [
        {
          month: 3,
          message: "Hola",
          messageUpdatedAt: 1700000000000,
          image: { type: "image/jpeg", data: JPEG },
          imageUpdatedAt: 1700000000001,
        },
      ],
    }),
  );
  assert.equal(months.length, 1);
  assert.equal(months[0].message, "Hola");
  assert.equal(months[0].image.type, "image/jpeg");
  assert.equal(months[0].imageUpdatedAt, 1700000000001);
});

test("una imagen no válida no borra la del dispositivo", () => {
  const html = Buffer.from("<html>").toString("base64");
  const { months } = parseBackup(
    base({
      months: [
        { month: 1, image: { type: "image/png", data: html }, imageUpdatedAt: 1700000000000 },
      ],
    }),
  );
  assert.equal(months[0].image, null);
  assert.equal(months[0].imageUpdatedAt, 0); // 0: no se aplica
});

test("ignora meses fuera de rango y recorta mensajes largos", () => {
  const { months } = parseBackup(
    base({
      months: [
        { month: 13 },
        { month: 0 },
        { month: 2, message: "x".repeat(80), messageUpdatedAt: 1 },
      ],
    }),
  );
  assert.deepEqual(
    months.map((m) => m.month),
    [2],
  );
  assert.equal(months[0].message.length, 50);
});

test("lee notas válidas y descarta las que no lo son", () => {
  const { entries } = parseBackup(
    base({
      entries: [
        {
          id: ID.toUpperCase(),
          day: "2026-12-24",
          time: "18:30",
          text: " Cena ",
          category: "familia",
          updatedAt: 1700000000000,
        },
        { id: "no-uuid", day: "2026-12-24", text: "x", updatedAt: 1 },
        { id: ID, day: "2026-02-30", text: "x", updatedAt: 1 }, // día que no existe
        { id: ID, day: "2026-12-24", text: "   ", updatedAt: 1 }, // vacía
        { id: ID, day: "2026-12-24", text: "x" }, // sin fecha de cambio
      ],
    }),
  );
  assert.equal(entries.length, 1);
  assert.deepEqual(entries[0], {
    id: ID,
    day: "2026-12-24",
    time: "18:30",
    text: "Cena",
    category: "familia",
    repeat: null,
    done: false,
    updatedAt: 1700000000000,
  });
});

test("hora no válida queda como «todo el día» y la categoría desconocida como personal", () => {
  const { entries } = parseBackup(
    base({
      entries: [
        { id: ID, day: "2026-01-01", time: "25:00", text: "x", category: "otra", updatedAt: 5 },
      ],
    }),
  );
  assert.equal(entries[0].time, null);
  assert.equal(entries[0].category, "personal");
});

test("las marcas de tiempo futuras se recortan a ahora", () => {
  const { entries } = parseBackup(
    base({ entries: [{ id: ID, day: "2026-01-01", text: "x", updatedAt: Date.now() + 1e10 }] }),
  );
  assert.ok(entries[0].updatedAt <= Date.now());
});

test("conserva la repetición válida de una nota y descarta la desconocida", () => {
  const { entries } = parseBackup(
    base({
      entries: [
        { id: ID, day: "1990-05-03", text: "Cumple", repeat: "yearly", updatedAt: 5 },
        { id: ID.replace("3f", "4f"), day: "2026-01-01", text: "x", repeat: "daily", updatedAt: 5 },
      ],
    }),
  );
  assert.deepEqual(
    entries.map((e) => e.repeat),
    ["yearly", null],
  );
});
