import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
  testDir: "tests/e2e",
  // Tes berbagi data demo di Supabase lokal; jalankan berurutan.
  workers: 1,
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...devices["Pixel 7"],
    launchOptions: process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : undefined,
  },
  webServer: {
    command: `npm run dev -- --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    env: {
      E2E: "1",
      // Tanpa peta Google: pemilih titik memakai lokasi perangkat (geolokasi palsu Playwright).
      NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: "",
      // Kunci VAPID khusus tes: tidak pernah mengirim ke layanan push sungguhan.
      NEXT_PUBLIC_VAPID_PUBLIC_KEY:
        "BDijK7_7T9_epqgPqqaANV5JJnELRiVWyNkuqDB8RZt8cE8oD_ZSMmkTJ_mLtLfMsG7-OqOv33QkAjEVzKJaQQc",
      VAPID_PRIVATE_KEY: "mQpu9EQxmBlgWyE7rIMxMq6qSpB96C9KkpvVp_sJWBs",
      VAPID_SUBJECT: "mailto:tes@larisin.id",
    },
  },
});
