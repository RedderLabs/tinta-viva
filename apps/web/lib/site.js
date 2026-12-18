// Dirección pública de la web (URL canónica, sitemap e imagen para compartir).
// En Coolify se puede cambiar con la variable SITE_URL.
export const SITE_URL = (process.env.SITE_URL || "https://calendario.redderlabs.com").replace(
  /\/$/,
  "",
);
