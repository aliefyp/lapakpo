import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Badge dev Next menimpa tab kanan bawah di navigasi HP, jadi dimatikan untuk server tes E2E.
  devIndicators: process.env.E2E ? false : undefined,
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
