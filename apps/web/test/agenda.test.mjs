import assert from "node:assert/strict";
import { test } from "node:test";
import { nextOccurrence, occursOn, search, toICS, upcoming } from "../public/calendario/agenda-lib.js";
import { easter, holidaysFor, isOfficial, scopeLabel } from "../public/calendario/festivos.js";

const note = (o) => ({
  id: "3f2b8c1e-9a4d-4e7b-8c2a-1d5e6f7a8b9c",
  time: null,
  text: "x",
  category: "personal",
  repeat: null,
  updatedAt: 1,
  ...o,
});

test("notas que se repiten: semana, mes y año, desde su día de inicio", () => {
  const weekly = note({ day: "2026-12-17", repeat: "weekly" }); // jueves
  assert.equal(occursOn(weekly, "2026-12-17"), true);
  assert.equal(occursOn(weekly, "2026-12-24"), true);
  assert.equal(occursOn(weekly, "2027-01-07"), true);
  assert.equal(occursOn(weekly, "2026-12-25"), false);
  assert.equal(occursOn(weekly, "2026-12-10"), false); // antes de empezar
  const monthly = note({ day: "2026-01-31", repeat: "monthly" });
  assert.equal(occursOn(monthly, "2026-03-31"), true);
  assert.equal(occursOn(monthly, "2026-02-28"), false); // febrero no tiene 31: se salta
  const birthday = note({ day: "1990-05-03", repeat: "yearly" });
  assert.equal(occursOn(birthday, "2027-05-03"), true);
  assert.equal(occursOn(birthday, "2027-05-04"), false);
  assert.equal(occursOn(note({ day: "2026-12-24" }), "2026-12-24"), true);
  assert.equal(occursOn(note({ day: "2026-12-24" }), "2027-12-24"), false);
});

test("las semanas se cuentan bien al cambiar la hora (marzo y octubre)", () => {
  const weekly = note({ day: "2027-03-22", repeat: "weekly" });
  assert.equal(occursOn(weekly, "2027-03-29"), true);
  assert.equal(occursOn(weekly, "2027-11-01"), true);
});

test("próxima vez y próximos días", () => {
  const birthday = note({ day: "1990-05-03", repeat: "yearly" });
  assert.equal(nextOccurrence(birthday, "2026-12-18"), "2027-05-03");
  assert.equal(nextOccurrence(note({ day: "2026-01-01" }), "2026-12-18"), null);
  const days = upcoming(
    [
      note({ day: "2026-12-24", text: "Cena" }),
      note({ id: "b", day: "2026-12-01", repeat: "weekly", time: "09:00" }),
    ],
    "2026-12-18",
    10,
  );
  assert.deepEqual(
    days.map((d) => [d.iso, d.entries.length]),
    [
      ["2026-12-22", 1],
      ["2026-12-24", 1],
    ],
  );
});

test("buscar ignora tildes y mayúsculas, exige todas las palabras y filtra por categoría", () => {
  const notes = [
    note({
      id: "1",
      day: "2026-12-24",
      text: "Cena de Navidad con la familia",
      category: "familia",
    }),
    note({ id: "2", day: "2026-11-02", text: "Canción para el cumpleaños", category: "ocio" }),
    note({ id: "3", day: "2027-01-10", text: "Revisión médica", category: "salud" }),
  ];
  const ids = (q, cat) => search(notes, q, cat, "2026-12-18").map((r) => r.entry.id);
  assert.deepEqual(ids("cancion", null), ["2"]);
  assert.deepEqual(ids("CENA familia", null), ["1"]);
  assert.deepEqual(ids("", "salud"), ["3"]);
  // Primero lo que viene (por fecha) y después lo pasado.
  assert.deepEqual(ids("", null), ["1", "3", "2"]);
});

test(".ics: día completo, con hora, repetición, escapes y líneas de 75 bytes", () => {
  const ics = toICS(
    [
      note({ id: "a", day: "2026-12-24", text: "Cena; con amigos, y más" }),
      note({
        id: "b",
        day: "1990-05-03",
        time: "23:30",
        text: "Cumple de Ana",
        repeat: "yearly",
        category: "familia",
      }),
      note({ id: "c", day: "2026-12-30", text: "á".repeat(80) }),
    ],
    (id) => ({ familia: "Familia" })[id] ?? id,
    new Date("2026-12-18T10:00:00Z"),
  );
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\n"));
  assert.ok(ics.includes("DTSTART;VALUE=DATE:20261224\r\nDTEND;VALUE=DATE:20261225"));
  assert.ok(ics.includes("SUMMARY:Cena\\; con amigos\\, y más"));
  assert.ok(ics.includes("DTSTART:19900503T233000\r\nDTEND:19900504T003000"));
  assert.ok(ics.includes("RRULE:FREQ=YEARLY"));
  assert.ok(ics.includes("CATEGORIES:Familia"));
  assert.ok(ics.includes("DTSTAMP:20261218T100000Z"));
  for (const line of ics.split("\r\n"))
    assert.ok(new TextEncoder().encode(line).length <= 75, line);
});

test("Pascua y festivos de referencia", () => {
  assert.deepEqual(easter(2026), [4, 5]);
  assert.deepEqual(easter(2027), [3, 28]);
  const april2026 = holidaysFor(2026, 3).map((h) => `${h.day} ${h.name}`);
  assert.ok(april2026.includes("2 Jueves Santo"));
  assert.ok(april2026.includes("3 Viernes Santo"));
});

test("2027 usa la tabla del BOE y filtra por comunidad", () => {
  assert.equal(isOfficial(2027), true);
  assert.equal(isOfficial(2026), false);
  // El 15 de agosto cae en domingo y Madrid lo pasa al lunes; Cataluña no.
  assert.deepEqual(
    holidaysFor(2027, 7, "MD").map((h) => h.day),
    [16],
  );
  assert.deepEqual(
    holidaysFor(2027, 7, "CT").map((h) => h.day),
    [],
  );
  const marzoCT = holidaysFor(2027, 2, "CT").map((h) => h.name);
  assert.ok(!marzoCT.includes("Jueves Santo"));
  assert.ok(marzoCT.includes("Lunes de Pascua"));
  // Sin comunidad elegida, salen todos (también los regionales).
  assert.ok(holidaysFor(2027, 2).length > holidaysFor(2027, 2, "CT").length);
  // Cada comunidad tiene 12 festivos en 2027.
  const total = (region) =>
    Array.from({ length: 12 }, (_, m) => holidaysFor(2027, m, region).length).reduce(
      (a, b) => a + b,
    );
  for (const region of ["AN", "CT", "MD", "PV", "VC", "GA", "CE", "ML"])
    assert.equal(total(region), 12, region);
});

test("texto del ámbito", () => {
  assert.equal(scopeLabel(null), "Toda España");
  assert.equal(scopeLabel(["CT"]), "Cataluña");
  assert.equal(scopeLabel(["GA", "MD"]), "Galicia y Comunidad de Madrid");
  assert.equal(
    holidaysFor(2027, 2).find((h) => h.name === "Jueves Santo").scope,
    "Todas las comunidades salvo Cataluña y Comunitat Valenciana",
  );
});

test("parseICS lee eventos de Google/Apple, con y sin hora, y las repeticiones sencillas", async () => {
  const { parseICS, toICS } = await import("../public/calendario/agenda-lib.js");
  const ics = [
    "BEGIN:VCALENDAR",
    "BEGIN:VEVENT",
    "DTSTART;VALUE=DATE:20270115",
    "SUMMARY:Cumpleaños de Ana\\, con tarta",
    "RRULE:FREQ=YEARLY",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "DTSTART;TZID=Europe/Madrid:20270120T093000",
    "SUMMARY:Reunión muy larga que se parte en",
    "  dos líneas",
    "RRULE:FREQ=WEEKLY;INTERVAL=2",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "DTSTART:20270201T080000Z",
    "SUMMARY:En UTC",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "DTSTART:20270202",
    "SUMMARY:Cancelado",
    "STATUS:CANCELLED",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "DTSTART:20270203",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  // Hora de aquí = UTC + 1 (Madrid en invierno), sin depender de la zona del equipo de pruebas.
  const plusOne = (ms) => {
    const d = new Date(ms + 3600e3);
    return { getFullYear: () => d.getUTCFullYear(), getMonth: () => d.getUTCMonth(), getDate: () => d.getUTCDate(), getHours: () => d.getUTCHours(), getMinutes: () => d.getUTCMinutes() };
  };
  assert.deepEqual(parseICS(ics, plusOne), [
    { day: "2027-01-15", time: null, text: "Cumpleaños de Ana, con tarta", repeat: "yearly" },
    { day: "2027-01-20", time: "09:30", text: "Reunión muy larga que se parte en dos líneas", repeat: null },
    { day: "2027-02-01", time: "09:00", text: "En UTC", repeat: null },
  ]);
  // Lo que exporta Tinta Viva se vuelve a importar igual.
  const back = parseICS(
    toICS([{ id: "a", day: "2027-03-01", time: "18:15", text: "Clase; de yoga", category: "salud", repeat: "weekly", updatedAt: 1 }]),
  );
  assert.deepEqual(back, [{ day: "2027-03-01", time: "18:15", text: "Clase; de yoga", repeat: "weekly" }]);
});
