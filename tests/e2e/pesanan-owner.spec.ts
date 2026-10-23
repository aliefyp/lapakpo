import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

// Butuh Supabase lokal dengan seed demo (`npm run db -- db reset`).
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  process.env.SUPABASE_SECRET_KEY ??
    "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz",
  { auth: { persistSession: false } },
);

function seededDate() {
  const d = new Date(Date.now() + 7 * 3600_000);
  d.setUTCDate(d.getUTCDate() + 2);
  return d.toISOString().slice(0, 10);
}

async function signIn(page: Page) {
  await page.goto("/masuk");
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await page.goto(
    `/dashboard?tanggal=${seededDate()}&po=44444444-0000-0000-0000-000000000002`,
  );
}

test.describe.configure({ mode: "serial" });
test.afterAll(async () => {
  await admin.from("orders").delete().like("customer_name", "Pak Joko%");
});

test("owner adds a manual order from a chat", async ({ page }) => {
  await signIn(page);
  await page.getByRole("link", { name: "Tambah pesanan" }).click();
  await expect(
    page.getByRole("heading", { name: "Pesanan manual" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Simpan pesanan" }).click();
  await expect(
    page.getByText("Pesanan harus berisi minimal satu menu."),
  ).toBeVisible();
  await expect(page.getByText("Isi nama pemesan.")).toBeVisible();

  await page
    .getByRole("button", { name: "Tambah Risoles Mayo (isi 10)" })
    .click();
  await page.getByLabel("Nama").fill("Pak Joko");
  await page.getByLabel("Nomor WhatsApp").fill("0815 5555 0000");
  await page.getByText("Diantar", { exact: true }).click();
  await page.getByLabel("Alamat pengantaran").fill("Jl. Kenanga 5");
  await page.getByLabel("Ongkir").fill("8000");
  await expect(page.getByText("Rp 53.000")).toBeVisible();
  await page.getByRole("button", { name: "Simpan pesanan" }).click();

  await expect(page).toHaveURL(/\/dashboard\?tanggal=/);
  const card = page.getByRole("article", { name: /Pak Joko/ });
  await expect(card).toContainText("Rp 53.000");
  await expect(
    card.getByRole("button", { name: "Tandai Diproses" }),
  ).toBeVisible();
});

test("owner edits items, payment and status of an order", async ({ page }) => {
  await signIn(page);
  await page
    .getByRole("article", { name: /Pak Joko/ })
    .getByRole("link", { name: "Ubah" })
    .click();
  await expect(page.getByLabel("Nama")).toHaveValue("Pak Joko");

  await page.getByRole("button", { name: "Tambah Bolu Pandan" }).click();
  await page.getByLabel("Pembayaran").selectOption("dp");
  await page.getByLabel("Jumlah DP").fill("20000");
  await page.getByLabel("Status pesanan").selectOption("siap");
  await expect(page.getByText("Rp 123.000")).toBeVisible();
  await page.getByRole("button", { name: "Simpan perubahan" }).click();

  await expect(page).toHaveURL(/\/dashboard\?tanggal=/);
  const card = page.getByRole("article", { name: /Pak Joko/ });
  await expect(card).toContainText("Bolu Pandan ×1");
  await expect(card).toContainText("DP · sisa Rp 103.000");
  await expect(
    card.getByRole("button", { name: "Tandai Dikirim" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Rekap produksi" }).click();
  await expect(page.getByRole("button", { name: "Salin rekap" })).toBeVisible();
  await expect(
    page.getByRole("listitem").filter({ hasText: "Bolu Pandan" }),
  ).toContainText("4");
});
