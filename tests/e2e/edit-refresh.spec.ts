import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

// Butuh Supabase lokal dengan seed demo (`npm run db -- db reset`).
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  process.env.SUPABASE_SECRET_KEY ??
    "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz",
  { auth: { persistSession: false } },
);

const RISOLES_PO = "44444444-0000-0000-0000-000000000002";
const ORDER = "55555555-0000-0000-0000-000000000001";

async function signIn(page: Page) {
  await page.goto("/masuk");
  await page.getByText("Sudah punya akun dengan kata sandi?").click();
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

let originalName = "";
test.beforeAll(async () => {
  const { data } = await admin
    .from("orders")
    .select("customer_name")
    .eq("id", ORDER)
    .single();
  originalName = data?.customer_name ?? "";
});
test.afterAll(async () => {
  if (originalName)
    await admin
      .from("orders")
      .update({ customer_name: originalName })
      .eq("id", ORDER);
});

// Membuka lagi halaman edit yang baru disimpan harus menampilkan data terbaru, bukan isian lama.
test("reopening an edited order shows the saved data", async ({ page }) => {
  await signIn(page);
  await page.goto(`/dashboard/po/${RISOLES_PO}`);
  // Kartu bisa masih terbuka karena Next mempertahankan state halaman yang baru ditinggalkan.
  const expand = async (name: RegExp) => {
    const card = page.getByRole("button", { name }).first();
    if ((await card.getAttribute("aria-expanded")) !== "true")
      await card.click();
  };
  // Klik di dalam aplikasi (bukan memuat ulang halaman) supaya cache router ikut berperan.
  const openEdit = async () => {
    await expand(new RegExp(originalName));
    await page.locator(`a[href="/dashboard/pesanan/${ORDER}"]`).click();
    await expect(page.locator("#name")).toBeVisible();
  };

  await openEdit();
  await expect(page.locator("#name")).toHaveValue(originalName);
  await page.locator("#name").fill("Contoh Rina Baru");
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(page).toHaveURL(new RegExp(`/dashboard/po/${RISOLES_PO}`));

  // Papan sudah memuat nama baru; edit lagi harus ikut menampilkannya.
  await expand(/Contoh Rina Baru/);
  await page.locator(`a[href="/dashboard/pesanan/${ORDER}"]`).click();
  await expect(page.locator("#name")).toHaveValue("Contoh Rina Baru");
});

const PRODUCT = "33333333-0000-0000-0000-000000000001";

test("reopening an edited menu shows the saved data", async ({ page }) => {
  const { data } = await admin
    .from("products")
    .select("name")
    .eq("id", PRODUCT)
    .single();
  const original = data?.name ?? "";
  try {
    await signIn(page);
    await page.goto("/dashboard/menu");
    const openEdit = () =>
      page.locator(`a[href="/dashboard/menu/${PRODUCT}"]`).click();

    await openEdit();
    await expect(page.locator("#name")).toHaveValue(original);
    await page.locator("#name").fill(`${original} Baru`);
    await page.getByRole("button", { name: "Simpan perubahan" }).click();
    await expect(page).toHaveURL(/\/dashboard\/menu(\?|$)/);

    await openEdit();
    await expect(page.locator("#name")).toHaveValue(`${original} Baru`);
  } finally {
    if (original)
      await admin.from("products").update({ name: original }).eq("id", PRODUCT);
  }
});
