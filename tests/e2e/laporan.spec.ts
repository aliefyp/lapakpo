import { expect, test, type Page } from "@playwright/test";

// Butuh Supabase lokal dengan seed demo (`npm run db -- db reset`): riwayat 3 bulan sebelum bulan
// ini dengan HPP dan kuota, Contoh Lusi yang berhenti memesan, dan dua pesanan belum lunas
// (Contoh Rina, Contoh Budi) di PO Risoles & Bolu.

async function signIn(page: Page) {
  await page.goto("/masuk");
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

function monthOffset(offset: number) {
  const now = new Date();
  const d = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1),
  );
  return {
    key: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`,
    short: new Intl.DateTimeFormat("id-ID", {
      month: "short",
      timeZone: "UTC",
    }).format(d),
  };
}

test("owner reads the summary for a month and a longer range", async ({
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
    .getByRole("region", { name: "Tren 6 bulan" })
    .locator("ol");
  await expect(chart.locator("li")).toHaveCount(6);
  const labels = () => chart.locator("li > span:last-child").allInnerTexts();
  const window = [-5, -4, -3, -2, -1, 0].map((o) => monthOffset(o).short);
  await expect.poll(labels).toEqual(window);

  // Bulan sebelumnya disorot tanpa menggeser grafik.
  const prev = monthOffset(-1).key;
  await page.getByRole("link", { name: "Periode sebelumnya" }).click();
  await expect(page).toHaveURL(new RegExp(`bulan=${prev}$`));
  await expect(chart.locator('a[aria-current="date"]')).toHaveCount(1);
  await expect(chart.locator('a[aria-current="date"]')).toHaveAttribute(
    "href",
    `/dashboard/laporan?bulan=${prev}`,
  );
  await expect.poll(labels).toEqual(window);
  await expect(
    page.getByRole("heading", { name: /^Pre Order dikirim / }),
  ).not.toContainText("bulan ini");

  // Laba tersedia karena seed mengisi HPP.
  await page.getByRole("button", { name: "Laba" }).click();
  await expect(page.getByRole("button", { name: "Laba" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  // Rentang 3 bulan: satu batang mewakili 3 bulan, dan pembandingnya 3 bulan sebelumnya.
  await page.getByRole("link", { name: "3 bulan" }).click();
  await expect(page).toHaveURL(/rentang=3/);
  const quarters = page
    .getByRole("region", { name: "Tren per 3 bulan" })
    .locator("ol");
  await expect(quarters.locator("li")).toHaveCount(4);
  await expect(quarters.locator('a[aria-current="date"]')).toHaveCount(1);
  // Bulan lalu masuk ke periode 3 bulan yang berakhir bulan ini.
  const now = monthOffset(0).key;
  await expect(page).toHaveURL(new RegExp(`bulan=${now}&rentang=3`));
  await expect(quarters.locator('a[aria-current="date"]')).toHaveAttribute(
    "href",
    `/dashboard/laporan?bulan=${now}&rentang=3`,
  );
  await expect(quarters.locator("li > span:last-child").last()).toContainText(
    monthOffset(0).short,
  );
  await expect(page.getByText(/^Dibandingkan dengan /)).toBeVisible();

  // Tagihan dari semua bulan, dengan kode pesanan.
  const debts = page.getByRole("region", { name: "Belum lunas" });
  await expect(debts).toContainText("Contoh Rina");
  await expect(debts).toContainText("Contoh Budi");
  await expect(
    debts.getByRole("link", { name: /^#\w+$/ }).first(),
  ).toBeVisible();
});

test("owner sees which menus sell and which customers to greet", async ({
  page,
}) => {
  await signIn(page);
  const end = monthOffset(0).key;
  await page.goto(`/dashboard/laporan?bulan=${end}&rentang=3&tab=menu`);

  const menus = page.getByRole("region", { name: "Menu terlaris" });
  // Tabel di layar lebar, kartu di HP: ambil baris yang sedang terlihat.
  const risoles = menus
    .locator("tr, li")
    .filter({ hasText: "Risoles Mayo (isi 10)" })
    .filter({ visible: true });
  await expect(risoles).toContainText("Margin tipis");
  await expect(risoles).toContainText("24%");
  await expect(page.getByRole("region", { name: "Add-on" })).toContainText(
    "Taburan keju",
  );

  // Rentang ikut saat pindah tab.
  await page
    .getByRole("navigation", { name: "Bagian laporan" })
    .getByRole("link", { name: "Pelanggan" })
    .click();
  await expect(page).toHaveURL(/rentang=3&tab=pelanggan/);
  await expect(
    page
      .getByRole("region", { name: "Pelanggan terloyal" })
      .locator("tr, li")
      .filter({ hasText: "Contoh Tono" })
      .filter({ visible: true }),
  ).toContainText("Rp 1.290.000");

  const lapsed = page.getByRole("region", { name: "Perlu disapa lagi" });
  await expect(lapsed).toContainText("Contoh Lusi");
  await expect(
    lapsed.getByRole("link", { name: /Sapa Contoh Lusi/ }),
  ).toHaveAttribute("href", /wa\.me\/6281500000006/);
});

test("the old Keuangan link still opens the report", async ({ page }) => {
  await signIn(page);
  await page.goto("/dashboard/keuangan?bulan=2026-11");
  await expect(page).toHaveURL(/\/dashboard\/laporan\?bulan=2026-11$/);
  await expect(page.getByRole("heading", { name: "Laporan" })).toBeVisible();
});
