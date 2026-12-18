import assert from "node:assert/strict";
import { test } from "node:test";
import { parseDay, parseEntry } from "../lib/entries.js";
import { MAX_IMAGE_BYTES, sniffImage } from "../lib/images.js";

const ID = "3f2b8c1e-9a4d-4e7b-8c2a-1d5e6f7a8b9c";
const base = { id: ID, day: "2027-01-15", time: "09:30", text: " Dentista ", category: "salud", updatedAt: 1700000000000 };

test("parseEntry acepta una nota válida y la normaliza", () => {
  assert.deepEqual(parseEntry({ ...base, id: ID.toUpperCase(), repeat: "yearly", done: true }), {
    id: ID,
    day: "2027-01-15",
    time: "09:30",
    text: "Dentista",
    category: "salud",
    repeat: "yearly",
    done: true,
    deleted: false,
    updatedAt: 1700000000000,
  });
});

test("parseEntry rechaza notas no válidas", () => {
  assert.equal(parseEntry(null), null);
  assert.equal(parseEntry({ ...base, id: "no-es-uuid" }), null);
  assert.equal(parseEntry({ ...base, day: "2027-02-30" }), null); // ese día no existe
  assert.equal(parseEntry({ ...base, time: "25:00" }), null);
  assert.equal(parseEntry({ ...base, text: "   " }), null); // vacía
  assert.equal(parseEntry({ ...base, text: 42 }), null);
});

test("parseEntry limpia lo desconocido en vez de rechazar", () => {
  const e = parseEntry({ ...base, category: "<script>", repeat: "daily", done: "sí", text: "x".repeat(900) });
  assert.equal(e.category, null);
  assert.equal(e.repeat, null);
  assert.equal(e.done, false); // solo true cuenta
  assert.equal(e.text.length, 500);
});

test("parseEntry: una nota borrada no guarda texto, hora, categoría ni repetición", () => {
  assert.deepEqual(parseEntry({ ...base, repeat: "weekly", done: true, deleted: true }), {
    id: ID,
    day: "2027-01-15",
    time: null,
    text: null,
    category: null,
    repeat: null,
    done: false,
    deleted: true,
    updatedAt: 1700000000000,
  });
});

test("parseDay solo admite días que existen entre 1900 y 2200", () => {
  assert.equal(parseDay("2028-02-29"), "2028-02-29"); // bisiesto
  assert.equal(parseDay("2027-02-29"), null);
  assert.equal(parseDay("1899-12-31"), null);
  assert.equal(parseDay("2027-1-5"), null);
});

test("sniffImage reconoce JPEG, PNG y WebP por sus bytes, no por el nombre", () => {
  assert.equal(sniffImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
  assert.equal(sniffImage(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a])), "image/png");
  assert.equal(sniffImage(Buffer.from("RIFF\0\0\0\0WEBPVP8 ")), "image/webp");
  assert.equal(sniffImage(Buffer.from("GIF89a")), null);
  assert.equal(sniffImage(Buffer.from("<svg xmlns=")), null); // SVG podría llevar scripts
  assert.equal(MAX_IMAGE_BYTES, 4 * 1024 * 1024);
});
