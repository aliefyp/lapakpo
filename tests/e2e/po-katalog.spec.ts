import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

// Butuh Supabase lokal dengan seed demo (`npm run db -- db reset`).
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  process.env.SUPABASE_SECRET_KEY ??
    "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz",
  { auth: { persistSession: false } },
);

async function signIn(page: Page) {
  await page.goto("/masuk");
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

const RISOLES_PO = "44444444-0000-0000-0000-000000000002";
const STORE_ID = "22222222-2222-2222-2222-222222222222";

test.describe.configure({ mode: "serial" });
test.afterAll(async () => {
  await admin.from("stores").update({ plan: "pro" }).eq("id", STORE_ID);
  await admin.from("pre_orders").delete().like("title", "PO Tes Kue Kering%");
  await admin.from("products").delete().like("name", "Kastengel Tes%");
  // Tes membuka PO baru dengan menutup PO demo; buka lagi untuk tes berikutnya.
  await admin
    .from("pre_orders")
    .update({ status: "open" })
    .eq("id", RISOLES_PO);
});

test("owner adds a menu item with a photo", async ({ page }) => {
  await signIn(page);
  await page
    .getByRole("navigation", { name: "Menu owner" })
    .getByRole("link", { name: "Menu" })
    .click();
  await page.getByRole("link", { name: "Tambah menu" }).click();

  await page.getByRole("button", { name: "Simpan menu" }).click();
  await expect(page.getByText("Isi nama menu.")).toBeVisible();

  await page.getByLabel("Nama menu").fill("Kastengel Tes");
  await page.getByLabel("Harga jual").fill("95000");
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  );
  await page
    .locator('input[type="file"]')
    .setInputFiles({ name: "kue.png", mimeType: "image/png", buffer: png });
  await expect(page.getByText("Ganti foto")).toBeVisible();
  await page.getByRole("button", { name: "Simpan menu" }).click();

  await expect(page).toHaveURL(/\/dashboard\/menu$/);
  await expect(page.getByRole("link", { name: /Kastengel Tes/ })).toContainText(
    "Rp 95.000",
  );
  const { data } = await admin
    .from("products")
    .select("photo_path")
    .eq("name", "Kastengel Tes")
    .single();
  expect(data?.photo_path).toMatch(
    /^toko\/22222222-2222-2222-2222-222222222222\/menu-.+\.webp$/,
  );
});

test("only one PO can be open at a time", async ({ page }) => {
  // Toko demo Pro; tes ini memeriksa batas paket Gratis.
  await admin.from("stores").update({ plan: "gratis" }).eq("id", STORE_ID);
  await signIn(page);
  await page.goto("/dashboard/po/baru");
  await page.getByLabel("Nama PO").fill("PO Tes Kue Kering");
  await page.getByRole("checkbox", { name: "Kastengel Tes" }).check();
  await page.getByLabel("Kuota", { exact: true }).fill("20");

  // PO demo masih dibuka, jadi PO baru hanya bisa disimpan sebagai draf.
  await expect(page.getByRole("radio", { name: /^Buka/ })).toBeDisabled();
  await expect(
    page.getByText(/Hanya satu PO yang bisa dibuka\. PO Risoles & Bolu masih/),
  ).toBeVisible();
  // Membuka lebih dari satu PO adalah fitur PRO; toko ini belum punya.
  await expect(page.getByText("PRO", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Simpan PO" }).click();
  await expect(page).toHaveURL(/\/dashboard\/po$/);
  await expect(
    page.getByRole("listitem").filter({ hasText: "PO Tes Kue Kering" }),
  ).toContainText("Draft");

  // Tutup PO demo, lalu PO baru bisa dibuka.
  await page.getByRole("link", { name: "Ubah PO Risoles & Bolu" }).click();
  await expect(
    page.getByRole("heading", { name: "Ubah Pre Order" }),
  ).toBeVisible();
  await page.getByRole("radio", { name: /^Tutup/ }).check();
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(
    page.getByRole("listitem").filter({ hasText: "PO Risoles & Bolu" }),
  ).toContainText("Tutup");

  await page.getByRole("link", { name: "Ubah PO Tes Kue Kering" }).click();
  await expect(
    page.getByRole("heading", { name: "Ubah Pre Order" }),
  ).toBeVisible();
  await page.getByRole("radio", { name: /^Buka/ }).check();
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  const row = page
    .getByRole("listitem")
    .filter({ hasText: "PO Tes Kue Kering" });
  await expect(row).toContainText("Buka");

  // PO yang ditutup tidak menampilkan PO lain yang sedang dibuka.
  await page.goto(`/dapur-demo/${RISOLES_PO}`);
  await expect(page.getByText("PO tutup")).toBeVisible();
  await expect(
    page.getByRole("link", { name: /PO Tes Kue Kering/i }),
  ).toHaveCount(0);

  // Link toko langsung membuka menu PO yang sedang dibuka.
  await page.goto("/dapur-demo");
  await expect(
    page.getByRole("heading", { level: 1, name: /PO Tes Kue Kering/i }),
  ).toBeVisible();
  await expect(page.getByText("Kastengel Tes")).toBeVisible();
  await expect(page.getByText("Sisa 20")).toBeVisible();
});

test("closing and extending a PO", async ({ page }) => {
  await signIn(page);
  await page.goto("/dashboard/po");
  await page.getByRole("link", { name: "Ubah PO Tes Kue Kering" }).click();
  await expect(
    page.getByRole("heading", { name: "Ubah Pre Order" }),
  ).toBeVisible();
  await page.getByRole("radio", { name: /^Tutup/ }).check();
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(
    page.getByRole("listitem").filter({ hasText: "PO Tes Kue Kering" }),
  ).toContainText("Tutup");

  await page.getByRole("link", { name: "Ubah PO Tes Kue Kering" }).click();
  await expect(
    page.getByRole("heading", { name: "Ubah Pre Order" }),
  ).toBeVisible();
  await page.getByRole("radio", { name: /^Buka/ }).check();
  await page.getByLabel(/Batas tutup pesanan/).fill("2030-12-31T20:00");
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  const row = page
    .getByRole("listitem")
    .filter({ hasText: "PO Tes Kue Kering" });
  await expect(row).toContainText("Buka");
  await expect(row.getByRole("definition").first()).toHaveText(
    "Selasa, 31 Des, 20.00 WIB",
  );
});
