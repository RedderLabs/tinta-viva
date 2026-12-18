// Tinta Viva — festivos de España por comunidad autónoma.
// Para los años con calendario oficial publicado (BOE) se usa su tabla exacta, con los
// traslados de cada comunidad. Para los demás años, unas fechas de referencia que no recogen
// traslados. Los festivos locales (de cada municipio) no aparecen en ningún caso.

export const NATIONAL = "Toda España";

/** Comunidades y ciudades autónomas (id corto → nombre). */
export const REGIONS = [
  ["AN", "Andalucía"],
  ["AR", "Aragón"],
  ["AS", "Principado de Asturias"],
  ["IB", "Illes Balears"],
  ["CN", "Canarias"],
  ["CB", "Cantabria"],
  ["CM", "Castilla-La Mancha"],
  ["CL", "Castilla y León"],
  ["CT", "Cataluña"],
  ["VC", "Comunitat Valenciana"],
  ["EX", "Extremadura"],
  ["GA", "Galicia"],
  ["MD", "Comunidad de Madrid"],
  ["MC", "Región de Murcia"],
  ["NC", "Comunidad Foral de Navarra"],
  ["PV", "País Vasco"],
  ["RI", "La Rioja"],
  ["CE", "Ceuta"],
  ["ML", "Melilla"],
].map(([id, name]) => ({ id, name }));
const ALL = REGIONS.map((r) => r.id);
const nameOf = (id) => REGIONS.find((r) => r.id === id)?.name ?? id;
const except = (...ids) => ALL.filter((id) => !ids.includes(id));

// [mes (1-12), día, nombre, comunidades (null = toda España)]
// Fuente: Resolución de 8 de octubre de 2026 de la Dirección General de Trabajo
// (BOE-A-2026-21254), relación de fiestas laborales para el año 2027.
const OFFICIAL = {
  2027: [
    [1, 1, "Año Nuevo", null],
    [1, 6, "Epifanía del Señor", null],
    [3, 1, "Día de Andalucía", ["AN"]],
    [3, 1, "Día de les Illes Balears", ["IB"]],
    [3, 10, "Fiesta del Eid Fitr", ["ML"]],
    [3, 19, "San José", ["GA", "MD", "MC", "NC", "VC"]],
    [3, 25, "Jueves Santo", except("CT", "VC")],
    [3, 26, "Viernes Santo", null],
    [3, 29, "Lunes de Pascua", ["IB", "CT", "NC", "PV", "RI", "VC"]],
    [4, 23, "San Jorge · Día de Aragón", ["AR"]],
    [4, 23, "Fiesta de Castilla y León", ["CL"]],
    [5, 1, "Fiesta del Trabajo", null],
    [5, 17, "Día de las Letras Gallegas", ["GA"]],
    [5, 17, "Fiesta del Sacrificio (Eid al-Adha)", ["CE", "ML"]],
    [5, 27, "Corpus Christi", ["CM"]],
    [5, 31, "Día de Castilla-La Mancha", ["CM"]],
    [6, 9, "Día de la Región de Murcia", ["MC"]],
    [6, 9, "Día de La Rioja", ["RI"]],
    [6, 24, "San Juan", ["CT"]],
    [7, 28, "Día de las Instituciones de Cantabria", ["CB"]],
    [8, 5, "Nuestra Señora de África", ["CE"]],
    [8, 16, "Lunes siguiente a la Asunción de la Virgen", ["AN", "AR", "AS", "CN", "CL", "MD"]],
    [9, 8, "Día de Asturias", ["AS"]],
    [9, 8, "Día de Extremadura", ["EX"]],
    [9, 11, "Diada Nacional de Cataluña", ["CT"]],
    [9, 15, "La Bien Aparecida", ["CB"]],
    [10, 7, "Aniversario del primer Gobierno Vasco", ["PV"]],
    [10, 9, "Día de la Comunitat Valenciana", ["VC"]],
    [10, 11, "Fiesta en lugar del 15 de agosto", ["EX"]],
    [10, 12, "Fiesta Nacional de España", null],
    [11, 1, "Todos los Santos", null],
    [12, 6, "Día de la Constitución Española", null],
    [12, 8, "Inmaculada Concepción", null],
    [12, 25, "Natividad del Señor", null],
  ],
};
// Notas que el BOE añade a algunas comunidades ese año.
const OFFICIAL_NOTES = {
  2027: {
    CN: "Además, cada isla tiene su fiesta insular (Decreto 115/2026 de Canarias).",
    CT: "En Arán, el Lunes de Pascua se cambia por el 17 de junio (Fiesta de Arán).",
  },
};

// Fechas de referencia para los años sin tabla oficial.
const FIXED = [
  [1, 1, "Año Nuevo", null],
  [1, 6, "Epifanía del Señor (Reyes)", null],
  [2, 28, "Día de Andalucía", ["AN"]],
  [3, 1, "Día de las Illes Balears", ["IB"]],
  [4, 23, "Día de Aragón (San Jorge)", ["AR"]],
  [4, 23, "Día de Castilla y León", ["CL"]],
  [5, 1, "Fiesta del Trabajo", null],
  [5, 2, "Día de la Comunidad de Madrid", ["MD"]],
  [5, 17, "Día de las Letras Gallegas", ["GA"]],
  [5, 30, "Día de Canarias", ["CN"]],
  [5, 31, "Día de Castilla-La Mancha", ["CM"]],
  [6, 9, "Día de la Región de Murcia", ["MC"]],
  [6, 9, "Día de La Rioja", ["RI"]],
  [6, 24, "San Juan", ["CT"]],
  [7, 25, "Santiago Apóstol · Día Nacional de Galicia", ["GA"]],
  [8, 15, "Asunción de la Virgen", null],
  [9, 8, "Día de Asturias", ["AS"]],
  [9, 8, "Día de Extremadura", ["EX"]],
  [9, 11, "Diada Nacional de Cataluña", ["CT"]],
  [9, 15, "La Bien Aparecida", ["CB"]],
  [10, 9, "Día de la Comunitat Valenciana", ["VC"]],
  [10, 12, "Fiesta Nacional de España", null],
  [11, 1, "Todos los Santos", null],
  [12, 6, "Día de la Constitución", null],
  [12, 8, "Inmaculada Concepción", null],
  [12, 25, "Navidad", null],
  [12, 26, "San Esteban", ["CT"]],
];

/** Domingo de Pascua (algoritmo de Meeus/Jones/Butcher): [mes 1-12, día]. */
export function easter(y) {
  const a = y % 19,
    b = Math.floor(y / 100),
    c = y % 100,
    d = Math.floor(b / 4),
    e = b % 4,
    f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30,
    i = Math.floor(c / 4),
    k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7,
    m = Math.floor((a + 11 * h + 22 * l) / 451);
  return [Math.floor((h + l - 7 * m + 114) / 31), ((h + l - 7 * m + 114) % 31) + 1];
}

function reference(y) {
  const [em, ed] = easter(y);
  const movable = [
    [-3, "Jueves Santo", except("CT", "VC")],
    [-2, "Viernes Santo", null],
    [1, "Lunes de Pascua", ["CT", "VC", "NC", "PV"]],
  ].map(([off, name, regions]) => {
    const d = new Date(Date.UTC(y, em - 1, ed + off));
    return [d.getUTCMonth() + 1, d.getUTCDate(), name, regions];
  });
  return [...FIXED, ...movable];
}

/** ¿Hay calendario oficial (BOE) para ese año? */
export const isOfficial = (y) => y in OFFICIAL;

/** Texto del ámbito: "Toda España", "Cataluña", "Galicia, Madrid y Murcia" o "Todas salvo…". */
export function scopeLabel(regions) {
  if (!regions) return NATIONAL;
  const list = (ids) => {
    const names = ids.map(nameOf);
    return names.length > 1 ? `${names.slice(0, -1).join(", ")} y ${names.at(-1)}` : names[0];
  };
  const missing = ALL.filter((id) => !regions.includes(id));
  if (missing.length && missing.length <= 3) return `Todas las comunidades salvo ${list(missing)}`;
  return list(regions);
}

/** Festivos de un mes (0-11). Con `region`, solo los nacionales y los de esa comunidad.
 *  Devuelve [{ day, name, scope, national }] ordenados por día. */
export function holidaysFor(y, m, region = null) {
  return (OFFICIAL[y] ?? reference(y))
    .filter(
      ([mo, , , regions]) => mo === m + 1 && (!region || !regions || regions.includes(region)),
    )
    .map(([, day, name, regions]) => ({
      day,
      name,
      scope: scopeLabel(regions),
      national: !regions,
    }))
    .sort((a, b) => a.day - b.day);
}

/** Nota del BOE para la comunidad elegida ese año (o null). */
export const officialNote = (y, region) => (region && OFFICIAL_NOTES[y]?.[region]) || null;

// Comunidad elegida (por dispositivo).
const REGION_KEY = "tinta-viva-comunidad";
export function savedRegion() {
  try {
    const id = localStorage.getItem(REGION_KEY);
    return ALL.includes(id) ? id : null;
  } catch {
    return null;
  }
}
export function saveRegion(id) {
  try {
    if (ALL.includes(id)) localStorage.setItem(REGION_KEY, id);
    else localStorage.removeItem(REGION_KEY);
  } catch {}
}
export const REGION_STORAGE_KEY = REGION_KEY;
