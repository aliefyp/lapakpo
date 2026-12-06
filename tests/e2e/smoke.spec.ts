import { expect, test } from "@playwright/test";

// Atribusi wajib di halaman pemesan (CLAUDE.md). Halaman utama tidak lagi memuatnya.
test("store page shows bitbaki attribution", async ({ page }) => {
  await page.goto("/dapur-demo/44444444-0000-0000-0000-000000000002");
  const link = page.getByRole("link", { name: "bitbaki.com" });
  await expect(link).toHaveAttribute("href", "https://bitbaki.com");
});
