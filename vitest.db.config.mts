import { defineConfig } from "vitest/config";

// Integration test terhadap Supabase lokal (`npm run db -- start`).
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ["tests/integration/**/*.test.ts"],
    fileParallelism: false,
    testTimeout: 20_000,
  },
});
