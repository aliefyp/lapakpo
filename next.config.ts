import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Server tes E2E punya folder build sendiri: bisa jalan bersama `npm run dev` tanpa saling mengunci.
  distDir: process.env.E2E ? ".next-e2e" : ".next",
  // Badge dev Next menimpa tab kanan bawah di navigasi HP, jadi dimatikan untuk server tes E2E.
  devIndicators: process.env.E2E ? false : undefined,
  cacheComponents: true,
  // Halaman Keuangan berganti nama menjadi Laporan; tautan lama (dan ?bulan=) tetap jalan.
  redirects() {
    return [
      {
        source: "/dashboard/keuangan",
        destination: "/dashboard/laporan",
        permanent: true,
      },
    ];
  },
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
