import { expect, test, type Page } from "@playwright/test";

// Butuh Supabase lokal dengan seed demo (`npm run db -- db reset`): riwayat 3 bulan sebelum bulan
// ini, dan dua pesanan belum lunas (Contoh Rina, Contoh Budi) di PO Risoles & Bolu.

async function signIn(page: Page) {
  await page.goto("/masuk");
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

const monthShort = (offset: number) => {
  const now = new Date();
  const d = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1),
  );
  return new Intl.DateTimeFormat("id-ID", {
    month: "short",
    timeZone: "UTC",
  }).format(d);
};

test("owner reads monthly finance and who still owes money", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await signIn(page);
  await page
    .getByRole("navigation", { name: "Menu owner" })
    .first()
    .getByRole("link", { name: "Laporan" })
    .click();
  await expect(page.getByRole("heading", { name: "Laporan" })).toBeVisible();

  const chart = page
    .getByRole("region", { name: "6 bulan terakhir" })
    .locator("ol");
  await expect(chart.locator("li")).toHaveCount(6);
  const labels = () => chart.locator("li > span:last-child").allInnerTexts();
  const window = [-5, -4, -3, -2, -1, 0].map(monthShort);
  await expect.poll(labels).toEqual(window);

  // Bulan sebelumnya disorot, grafik tidak bergeser.
  await page.getByRole("link", { name: "Bulan sebelumnya" }).click();
  await expect(page).toHaveURL(/bulan=\d{4}-\d{2}/);
  const now = new Date();
  const prev = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1),
  );
  const prevMonth = `${prev.getUTCFullYear()}-${String(prev.getUTCMonth() + 1).padStart(2, "0")}`;
  await expect(page).toHaveURL(new RegExp(`bulan=${prevMonth}`));
  await expect(chart.locator('a[aria-current="date"]')).toHaveAttribute(
    "href",
    `/dashboard/laporan?bulan=${prevMonth}`,
  );
  await expect.poll(labels).toEqual(window);
  await expect(
    page.getByRole("heading", { name: /^Pre Order dikirim / }),
  ).not.toContainText("bulan ini");

  // Tiga grafik lewat toggle.
  await page.getByRole("button", { name: "Pesanan" }).click();
  await expect(page.getByRole("button", { name: "Pesanan" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  // Tagihan dari semua bulan, dengan kode pesanan.
  const debts = page.getByRole("region", { name: "Belum lunas" });
  await expect(debts).toContainText("Contoh Rina");
  await expect(debts).toContainText("Contoh Budi");
  await expect(
    debts.getByRole("link", { name: /^#\w+ · Rp/ }).first(),
  ).toBeVisible();
});

test("the old Keuangan link still opens the report", async ({ page }) => {
  await signIn(page);
  await page.goto("/dashboard/keuangan?bulan=2026-11");
  await expect(page).toHaveURL(/\/dashboard\/laporan\?bulan=2026-11$/);
  await expect(page.getByRole("heading", { name: "Laporan" })).toBeVisible();
});
