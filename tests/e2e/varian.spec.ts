import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

// Butuh Supabase lokal dengan seed demo (`npm run db -- db reset`).
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  process.env.SUPABASE_SECRET_KEY ??
    "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz",
  { auth: { persistSession: false } },
);
const STORE = "22222222-2222-2222-2222-222222222222";
const RISOLES_PO = "44444444-0000-0000-0000-000000000002";

test.describe.configure({ mode: "serial" });

/** PO demo dibagi dengan tes lain; kembalikan seperti semula (pesanan dulu, lalu menu PO). */
test.afterAll(async () => {
  await admin.from("orders").delete().like("customer_name", "% Varian");
  await admin.from("customers").delete().like("name", "% Varian");
  const { data: groups } = await admin
    .from("products")
    .select("id")
    .eq("store_id", STORE)
    .like("name", "Kaos Tes%");
  const ids = (groups ?? []).map((g) => g.id);
  if (ids.length > 0) {
    await admin.from("po_items").delete().in("product_id", ids);
    await admin
      .from("products")
      .delete()
      .in("id", ids)
      .not("parent_id", "is", null);
    await admin.from("products").delete().in("id", ids);
  }
});

async function signIn(page: Page) {
  await page.goto("/masuk");
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

test("owner creates a menu with variants, adds it to the PO, and customers order sizes", async ({
  page,
}) => {
  // IP sendiri supaya tidak ikut kena batas pesanan per IP dari tes checkout lain.
  await page.setExtraHTTPHeaders({ "x-forwarded-for": "203.0.113.88" });
  await signIn(page);

  // 1. Menu bervarian.
  await page.goto("/dashboard/menu/baru");
  await page.getByLabel("Nama menu").fill("Kaos Tes");
  await page.getByRole("radio", { name: /Dengan varian/ }).check();
  await page.getByLabel("Dibedakan menurut").fill("Ukuran");
  await page.getByLabel("Nama varian").nth(0).fill("S");
  await page.getByLabel("Harga jual").nth(0).fill("85000");
  await page.getByLabel("Nama varian").nth(1).fill("M");
  await page.getByLabel("Harga jual").nth(1).fill("90000");
  await page.getByRole("button", { name: "Simpan menu" }).click();
  await expect(page).toHaveURL(/\/dashboard\/menu$/);
  const card = page
    .getByRole("listitem")
    .filter({ hasText: "Kaos Tes" })
    .filter({ visible: true });
  await expect(card).toContainText("2 varian");
  await expect(card).toContainText("Rp 85.000 – Rp 90.000");
  await expect(card).toContainText("Ukuran: S, M");

  // 2. Masuk ke PO yang dibuka, harga dan kuota per varian.
  await page.goto(`/dashboard/po/${RISOLES_PO}/ubah`);
  await page
    .getByRole("listitem")
    .filter({ hasText: "Ukuran: 2 varian" })
    .getByRole("button", { name: "Pilih semua" })
    .click();
  const variantRow = (name: string) =>
    page
      .locator("li")
      .filter({
        has: page.getByRole("checkbox", { name, exact: true }),
      })
      .last();
  await variantRow("M").getByLabel("Kuota").fill("2");
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(page).toHaveURL(/\/dashboard\/po$/);

  // 3. Pemesan: satu baris untuk menu bervarian, mulai dari harga termurah.
  const store = await page.context().newPage();
  await store.setExtraHTTPHeaders({ "x-forwarded-for": "203.0.113.88" });
  await store.goto(`/dapur-demo/${RISOLES_PO}`);
  await expect(
    store.getByRole("heading", { name: "Kaos Tes", level: 3 }),
  ).toHaveCount(1);
  await expect(store.getByText("mulai Rp 85.000")).toBeVisible();
  await store.getByRole("button", { name: "Pilih ukuran Kaos Tes" }).click();

  const sheet = store.getByRole("dialog", { name: "Pilih ukuran Kaos Tes" });
  await sheet.getByRole("button", { name: "Tambah S" }).click();
  await sheet.getByRole("button", { name: "Tambah M" }).click();
  await sheet.getByRole("button", { name: "Tambah M" }).click();
  // Kuota M hanya 2: tombol tidak bisa menambah lagi.
  await expect(sheet.getByRole("button", { name: "Tambah M" })).toBeDisabled();
  // Tombol mati disertai alasannya.
  await expect(sheet.getByText("Batas sisa tercapai")).toBeVisible();
  await sheet
    .getByRole("button", { name: /^Tambah ke keranjang ?Rp 265\.000/ })
    .click();
  await expect(store.getByText("S 1, M 2 di keranjang")).toBeVisible();

  // Dibuka lagi: lembar menunjukkan apa yang sudah ada di keranjang per varian.
  await store.getByRole("button", { name: "Pilih ukuran Kaos Tes" }).click();
  const reopened = store.getByRole("dialog", { name: "Pilih ukuran Kaos Tes" });
  await expect(
    reopened.getByText("Semua sisa (2) sudah ada di keranjang Anda"),
  ).toBeVisible();
  await expect(reopened.getByText("1 sudah di keranjang")).toBeVisible();
  await store.keyboard.press("Escape");

  // 4. Checkout: tiap varian satu baris menu biasa.
  await store.getByRole("link", { name: "Lanjut" }).click();
  await expect(store.getByText("Kaos Tes · S")).toBeVisible();
  await expect(store.getByText("Kaos Tes · M")).toBeVisible();
  await store.getByLabel("Nama").fill("Dewi Varian");
  await store.getByLabel("Nomor WhatsApp").fill("0812-3456-7892");
  await store.getByText("Ambil sendiri", { exact: true }).click();
  await store.getByRole("button", { name: /^Pesan/ }).click();
  await expect(store.getByText("Pesanan tercatat")).toBeVisible();

  // 5. Kuota M terpakai habis: varian itu tidak bisa dipilih lagi.
  await store.goto(`/dapur-demo/${RISOLES_PO}`);
  await store.getByRole("button", { name: "Pilih ukuran Kaos Tes" }).click();
  const again = store.getByRole("dialog", { name: "Pilih ukuran Kaos Tes" });
  await expect(again.getByText("Habis")).toBeVisible();
  await expect(again.getByRole("button", { name: "Tambah M" })).toBeDisabled();
  await expect(again.getByRole("button", { name: "Tambah S" })).toBeEnabled();

  // 6. Owner melihat pesanan rinci per ukuran.
  await page.goto(`/dashboard/po/${RISOLES_PO}`);
  await expect(page.getByText("Kaos Tes · M").first()).toBeVisible();
});

test("a plain menu keeps its stepper next to a variant menu", async ({
  page,
}) => {
  await page.goto(`/dapur-demo/${RISOLES_PO}`);
  await expect(
    page.getByRole("button", { name: /^Tambah Risoles/ }).first(),
  ).toBeVisible();
});
