import { SITE_URL } from "@/lib/site";

// Páginas públicas. Ajustes y cuenta dependen de cada dispositivo: no se indexan.
export default function sitemap() {
  return [
    { url: `${SITE_URL}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE_URL}/calendario`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/calendario/privacidad`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
