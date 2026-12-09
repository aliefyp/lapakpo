import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

// Butuh Supabase lokal dengan seed demo (`npm run db -- db reset`).
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  process.env.SUPABASE_SECRET_KEY ??
    "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz",
  { auth: { persistSession: false } },
);
const RINA = "55555555-0000-0000-0000-000000000001";

/** Setelah login owner mendarat di Dashboard; tes lama bekerja dari daftar Pre Order. */
async function signIn(page: Page, landing = "/dashboard/po") {
  await page.goto("/masuk");
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  if (landing !== "/dashboard") await page.goto(landing);
}

/** Pesanan selalu dibuka dari Pre Order-nya. */
async function openRisoles(page: Page) {
  await page.getByRole("link", { name: /^PO Risoles & Bolu/ }).click();
  await expect(page).toHaveURL(/\/dashboard\/po\/[0-9a-f-]{36}$/);
}

test("guests are sent to the login page and wrong passwords are explained", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/masuk$/);
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("salah");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(
    page.getByText(/Email atau kata sandi belum cocok/),
  ).toBeVisible();
});

test("the dashboard summarises what needs attention across POs", async ({
  page,
}) => {
  await admin.from("orders").update({ status: "baru" }).eq("id", RINA);
  await signIn(page, "/dashboard");

  await expect(
    page.getByRole("heading", { level: 1, name: "Dashboard" }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("navigation", { name: "Menu owner" })
      .first()
      .getByRole("link", { name: "Dashboard" }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    page.getByRole("region", { name: "Perlu ditangani" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /^Omzet bulan ini/ }),
  ).toBeVisible();

  // Baris "pesanan baru" membuka papan PO yang sudah difilter.
  await page
    .getByRole("link", { name: /pesanan baru menunggu konfirmasi/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/dashboard\/po\/[0-9a-f-]{36}\?filter=baru$/);
});

test("owner opens a PO from the Pre Order list and advances an order", async ({
  page,
}) => {
  await admin.from("orders").update({ status: "baru" }).eq("id", RINA);
  await signIn(page);

  // Daftar Pre Order ada di /dashboard/po; pesanan dibuka dari PO-nya.
  await expect(
    page.getByRole("heading", { level: 1, name: "Pre Order" }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Menu owner" }).first(),
  ).not.toContainText("Pesanan");
  await openRisoles(page);
  await expect(
    page.getByRole("heading", { level: 1, name: "PO Risoles & Bolu" }),
  ).toBeVisible();
  // Daftar Pre Order yang baru ditinggalkan masih tersimpan tersembunyi di DOM.
  await expect(
    page.getByText("Buka", { exact: true }).filter({ visible: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Tutup pesanan", { exact: true }).filter({ visible: true }),
  ).toBeVisible();

  await expect(
    page.getByRole("definition").filter({ hasText: /^3$/ }),
  ).toBeVisible();
  const card = page.getByRole("article", { name: /Contoh Rina/ });
  await expect(
    card.getByRole("button", { name: /^Ongkir belum diisi/ }),
  ).toBeVisible();
  await card.getByRole("button", { name: "Tandai Dikonfirmasi" }).click();
  await expect(
    card.getByRole("button", { name: "Tandai Diproses" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: /^Baru/ })).toHaveCount(0);

  // Tap yang keliru bisa diurungkan dari pesan sesudahnya.
  await expect(
    page.getByText("Contoh Rina dipindah ke Dikonfirmasi."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Urungkan" }).click();
  await expect(
    card.getByRole("button", { name: "Tandai Dikonfirmasi" }),
  ).toBeVisible();

  await admin.from("orders").update({ status: "baru" }).eq("id", RINA);
});

test("owner filters unpaid orders and searches by name", async ({ page }) => {
  await signIn(page);
  await openRisoles(page);

  await page.getByRole("link", { name: /^Belum dibayar/ }).click();
  await expect(page).toHaveURL(/filter=belum-bayar/);
  await expect(page.getByRole("article")).toHaveCount(2);
  await expect(page.getByRole("article", { name: /Contoh Sari/ })).toHaveCount(
    0,
  );

  await page.getByRole("link", { name: "Tampilkan semua" }).click();
  await expect(page).not.toHaveURL(/filter=/);
  // Hasil menyusul ketikan tanpa Enter.
  await page.getByRole("searchbox", { name: "Cari pesanan" }).fill("sari");
  await expect(page).toHaveURL(/q=sari/);
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(
    page.getByRole("article", { name: /Contoh Sari/ }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Tampilkan semua" }).click();
  await expect(page).not.toHaveURL(/q=/);
  await expect(
    page.getByRole("searchbox", { name: "Cari pesanan" }),
  ).toHaveValue("");
});

test("production recap and delivery list can be copied", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await signIn(page);
  await openRisoles(page);

  await page.getByRole("link", { name: "Produksi", exact: true }).click();
  await expect(page.getByRole("button", { name: "Salin rekap" })).toBeVisible();
  const recap = page
    .getByRole("listitem")
    .filter({ hasText: "Risoles Mayo (isi 10)" });
  await expect(recap).toContainText("5");
  await page.getByRole("button", { name: "Salin rekap" }).click();
  // Nama tombol berubah jadi "Tersalin" sesudah berhasil menyalin.
  await expect(page.getByRole("button", { name: "Tersalin" })).toBeVisible();
  const recapText = await page.evaluate(() => navigator.clipboard.readText());
  expect(recapText).toContain("*Rekap produksi PO Risoles & Bolu*");
  expect(recapText).toContain("• Risoles Mayo (isi 10): 5");

  await page.getByRole("link", { name: "Delivery", exact: true }).click();
  await expect(page.getByText("Jl. Mawar 2, RT 03/RW 04")).toBeVisible();
  await page.getByRole("button", { name: "Salin daftar antar" }).click();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  // Nomor urut bergantung pada pesanan lain yang dibuat tes sebelumnya; cukup pastikan barisnya ada.
  expect(text).toMatch(/\d+\. Contoh Rina \(0813-0000-0001\)/);
  expect(text).toContain("*Ambil sendiri*");
  expect(text).not.toContain("Contoh Dewi");
});

test("owner signs out", async ({ page }) => {
  await signIn(page);
  await page
    .getByRole("navigation", { name: "Menu owner" })
    .getByRole("link", { name: "Toko" })
    .click();
  await page.getByRole("button", { name: "Keluar" }).click();
  await page.getByRole("button", { name: "Ya, keluar" }).click();
  await expect(page).toHaveURL(/\/masuk$/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/masuk$/);
});
