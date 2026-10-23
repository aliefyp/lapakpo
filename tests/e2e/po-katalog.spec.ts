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

test.describe.configure({ mode: "serial" });
test.afterAll(async () => {
  await admin.from("pre_orders").delete().like("title", "PO Tes Kue Kering%");
  await admin.from("products").delete().like("name", "Kastengel Tes%");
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
  await page.getByLabel("Harga dasar").fill("95000");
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

test("owner creates a PO, opens it and customers can see it", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/dashboard/po/baru");
  await page.getByLabel("Nama PO").fill("PO Tes Kue Kering");
  await page.getByRole("checkbox", { name: "Kastengel Tes" }).check();
  await page.getByLabel("Kuota", { exact: true }).fill("20");
  await page.getByRole("radio", { name: /^Dibuka/ }).check();
  await page.getByRole("button", { name: "Simpan PO" }).click();

  await expect(page).toHaveURL(/\/dashboard\/po$/);
  const row = page
    .getByRole("listitem")
    .filter({ hasText: "PO Tes Kue Kering" });
  await expect(row).toContainText("Dibuka");
  await expect(
    row.getByRole("button", { name: "Salin link PO" }),
  ).toBeVisible();

  await page.goto("/dapur-demo");
  await page.getByRole("link", { name: /PO Tes Kue Kering/i }).click();
  await expect(page.getByText("Kastengel Tes")).toBeVisible();
  await expect(page.getByText("Sisa 20")).toBeVisible();
});

test("closing and extending a PO", async ({ page }) => {
  await signIn(page);
  await page.goto("/dashboard/po");
  await page.getByRole("link", { name: /PO Tes Kue Kering/ }).click();
  await expect(page.getByRole("heading", { name: "Ubah PO" })).toBeVisible();
  await page.getByRole("radio", { name: /^Ditutup/ }).check();
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(
    page.getByRole("listitem").filter({ hasText: "PO Tes Kue Kering" }),
  ).toContainText("Ditutup");

  await page.getByRole("link", { name: /PO Tes Kue Kering/ }).click();
  await expect(page.getByRole("heading", { name: "Ubah PO" })).toBeVisible();
  await page.getByRole("radio", { name: /^Dibuka/ }).check();
  await page.getByLabel(/Batas tutup pesanan/).fill("2030-12-31T20:00");
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  const row = page
    .getByRole("listitem")
    .filter({ hasText: "PO Tes Kue Kering" });
  await expect(row).toContainText("Dibuka");
  await expect(row).toContainText("Tutup Sel, 31 Des 20.00 WIB");
});
