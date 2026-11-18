import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  process.env.SUPABASE_SECRET_KEY ??
    "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz",
  { auth: { persistSession: false } },
);
const SLUG = `tes-kategori-${Date.now().toString(36)}`;
let storeId = "";

test.describe.configure({ mode: "serial" });
test.afterAll(async () => {
  await admin.from("categories").delete().eq("name", "Kue Tes Kategori");
  if (storeId) await admin.from("stores").delete().eq("id", storeId);
});

test("owner groups menus into a category", async ({ page }) => {
  await page.goto("/masuk");
  await page.getByText("Sudah punya akun dengan kata sandi?").click();
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);

  await page.goto("/dashboard/menu?tab=kategori");
  await page.getByRole("link", { name: "Tambah kategori" }).click();
  await page.getByLabel("Nama kategori").fill("Kue Tes Kategori");
  await page.getByLabel("Deskripsi (opsional)").fill("Kue kering lebaran.");
  await page.getByLabel(/^Brownies Panggang/).check();
  await page.getByRole("button", { name: "Simpan kategori" }).click();

  await expect(page).toHaveURL(/\/dashboard\/menu\?tab=kategori$/);
  await expect(
    page
      .getByRole("listitem")
      .filter({ hasText: "Kue Tes Kategori" })
      .filter({ visible: true }),
  ).toContainText("1 menu");

  // Daftar menu owner ikut dikelompokkan.
  await page.goto("/dashboard/menu");
  await expect(
    page.getByRole("heading", { name: /^Kue Tes Kategori/ }),
  ).toBeVisible();
});

test("the store page shows menus under their category", async ({ page }) => {
  const { data: store } = await admin
    .from("stores")
    .insert({
      owner_id: "11111111-1111-1111-1111-111111111111",
      slug: SLUG,
      name: "Toko Kategori",
      wa_number: "6281200000000",
    })
    .select()
    .single();
  storeId = store!.id;
  const { data: category } = await admin
    .from("categories")
    .insert({
      store_id: storeId,
      name: "Dimsum Ori",
      description: "Dimsum ayam kukus klasik.",
    })
    .select()
    .single();
  const { data: products } = await admin
    .from("products")
    .insert([
      {
        store_id: storeId,
        name: "Dimsum Ori isi 6",
        base_price: 22000,
        category_id: category!.id,
        sort: 1,
      },
      { store_id: storeId, name: "Sago Mango", base_price: 20000, sort: 2 },
    ])
    .select();
  const { data: po } = await admin
    .from("pre_orders")
    .insert({
      store_id: storeId,
      title: "PO Kategori",
      status: "open",
      closes_at: new Date(Date.now() + 86_400_000).toISOString(),
      delivery_date: new Date(Date.now() + 2 * 86_400_000)
        .toISOString()
        .slice(0, 10),
    })
    .select()
    .single();
  await admin.from("po_items").insert(
    products!.map((p, i) => ({
      pre_order_id: po!.id,
      product_id: p.id,
      price: p.base_price,
      sort: i + 1,
    })),
  );

  await page.goto(`/${SLUG}`);
  await expect(
    page.getByRole("heading", { level: 2, name: "Dimsum Ori" }),
  ).toBeVisible();
  await expect(page.getByText("Dimsum ayam kukus klasik.")).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 3, name: "Dimsum Ori isi 6" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "Lainnya" }),
  ).toBeVisible();

  // Navigasi cepat ke kategori. Halaman tes pendek (sudah mentok bawah sejak awal), jadi
  // sorotan diperiksa sesudah chip diketuk.
  const nav = page.getByRole("navigation", { name: "Kategori menu" });
  await nav.getByRole("link", { name: "Dimsum Ori" }).click();
  await expect(nav.getByRole("link", { name: "Dimsum Ori" })).toHaveAttribute(
    "aria-current",
    "true",
  );
  await nav.getByRole("link", { name: "Lainnya" }).click();
  await expect(nav.getByRole("link", { name: "Lainnya" })).toHaveAttribute(
    "aria-current",
    "true",
  );
  await expect(page).toHaveURL(/#kategori-lainnya$/);

  // Tombol "Menu" membuka daftar kategori dan melompat ke kategori yang dipilih.
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Kategori menu" });
  await expect(sheet).toBeVisible();
  await sheet.getByRole("button", { name: /^Dimsum Ori/ }).click();
  await expect(sheet).toBeHidden();
  await expect(page).not.toHaveURL(/#kategori-lainnya$/);
});
