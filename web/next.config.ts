import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Alle Seiten sind nutzerabhängig und werden pro Anfrage gerendert –
  // Cache Components / Partial Prefetching bringen hier nichts.
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
