import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import * as XLSX from "xlsx";

// Butuh Supabase lokal dengan seed demo (`npm run db -- db reset`).
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  process.env.SUPABASE_SECRET_KEY ??
    "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz",
  { auth: { persistSession: false } },
);

const STORE_ID = "22222222-2222-2222-2222-222222222222";

async function signIn(page: Page) {
  await page.goto("/masuk");
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

/** Berkas uji: satu menu baru, satu menu bervarian baru, satu yang sudah ada, dan satu baris salah. */
function fixture(): Buffer {
  const wb = XLSX.utils.book_new();
  const rows = [
    [
      "nama",
      "kategori",
      "deskripsi",
      "harga",
      "varian",
      "label varian",
      "tampil",
    ],
    ["Donat Tes Impor", "Tes Impor", "Donat uji.", 5000, "", "", "ya"],
    ["Kaos Tes Impor", "Tes Impor", "Kaos uji.", 85000, "S", "Ukuran", "ya"],
    ["Kaos Tes Impor", "Tes Impor", "Kaos uji.", 90000, "M", "Ukuran", "ya"],
    ["Risoles Mayo (isi 10)", "", "", 45000, "", "", "ya"],
    ["Salah Tes Impor", "", "", "", "", "", "ya"],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), "Menu");
  return Buffer.from(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
}

test.afterAll(async () => {
  const { data: parents } = await admin
    .from("products")
    .select("id")
    .eq("store_id", STORE_ID)
    .like("name", "%Tes Impor%");
  for (const p of parents ?? []) {
    await admin.from("products").delete().eq("parent_id", p.id);
  }
  await admin
    .from("products")
    .delete()
    .eq("store_id", STORE_ID)
    .like("name", "%Tes Impor%");
  await admin
    .from("categories")
    .delete()
    .eq("store_id", STORE_ID)
    .eq("name", "Tes Impor");
});

test("owner imports menus from Excel: preview, skip existing, then save", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/dashboard/menu/impor");
  // Tunggu halaman siap (hydrated) sebelum memilih berkas, supaya handler perubahan terpasang.
  await page.waitForLoadState("networkidle");

  await page.locator('input[type="file"]').setInputFiles({
    name: "menu.xlsx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    buffer: fixture(),
  });

  await expect(
    page.getByText("2 menu akan diimpor", { exact: true }),
  ).toBeVisible({ timeout: 15000 });
  await expect(
    page.getByRole("heading", { name: "1 menu dilewati, sudah ada di toko" }),
  ).toBeVisible();
  await expect(
    page.getByText(/Salah.*baris 6.*Isi harga angka\./),
  ).toBeVisible();

  await page.getByRole("button", { name: "Impor 2 menu" }).click();
  await expect(page).toHaveURL(/\/dashboard\/menu$/);

  const { data: donat } = await admin
    .from("products")
    .select("name, base_price, categories(name)")
    .eq("store_id", STORE_ID)
    .eq("name", "Donat Tes Impor")
    .single();
  expect(donat?.base_price).toBe(5000);
  expect(donat?.categories).toEqual(
    expect.objectContaining({ name: "Tes Impor" }),
  );

  const { data: kaos } = await admin
    .from("products")
    .select("id, variant_label")
    .eq("store_id", STORE_ID)
    .eq("name", "Kaos Tes Impor")
    .single();
  expect(kaos?.variant_label).toBe("Ukuran");
  const { data: kids } = await admin
    .from("products")
    .select("variant_name, base_price")
    .eq("parent_id", kaos!.id)
    .order("sort");
  expect(kids).toEqual([
    { variant_name: "S", base_price: 85000 },
    { variant_name: "M", base_price: 90000 },
  ]);
});
