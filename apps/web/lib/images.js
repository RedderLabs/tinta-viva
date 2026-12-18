// Imágenes de los meses: tamaño máximo y tipo real por los primeros bytes.
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

/** Tipo real según los primeros bytes (no nos fiamos del Content-Type). */
export function sniffImage(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  const ascii = (from, to) => String.fromCharCode(...b.slice(from, to));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}
