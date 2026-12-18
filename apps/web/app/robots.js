import { SITE_URL } from "@/lib/site";

export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/calendario/agenda", "/calendario/ajustes", "/calendario/cuenta"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
