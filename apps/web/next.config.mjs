import { fileURLToPath } from "node:url";

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@tinta-viva/ink", "@tinta-viva/tokens"],
  turbopack: { root: fileURLToPath(new URL("../..", import.meta.url)) },
  async rewrites() {
    // El calendario (PWA) son páginas HTML estáticas en public/calendario/.
    return [
      { source: "/calendario", destination: "/calendario/index.html" },
      { source: "/calendario/ajustes", destination: "/calendario/ajustes.html" },
      { source: "/calendario/cuenta", destination: "/calendario/cuenta.html" },
    ];
  },
};

export default nextConfig;
