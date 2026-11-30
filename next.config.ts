import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // IP del PC in rete locale, per aprire il sito dal telefono
  allowedDevOrigins: ["192.168.0.4"],
  cacheComponents: true,
  partialPrefetching: true,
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
