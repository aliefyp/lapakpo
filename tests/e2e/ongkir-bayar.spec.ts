import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

// Toko sementara sendiri (bukan data demo): PO dengan ongkir flat dan info pembayaran.
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  process.env.SUPABASE_SECRET_KEY ??
    "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz",
  { auth: { persistSession: false } },
);
const SLUG = `tes-ongkir-${Date.now().toString(36)}`;
let storeId = "";
let poId = "";

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  const { data: store, error } = await admin
    .from("stores")
    .insert({
      owner_id: "11111111-1111-1111-1111-111111111111",
      slug: SLUG,
      name: "Toko Ongkir",
      wa_number: "6281200000000",
      payment_info:
        "BCA 1234 5678 90 a.n. Toko Ongkir\nBayar penuh sebelum dikirim",
    })
    .select()
    .single();
  if (error) throw error;
  storeId = store.id;
  const { data: product } = await admin
    .from("products")
    .insert({ store_id: storeId, name: "Kue Tes", base_price: 50000 })
    .select()
    .single();
  const { data: po } = await admin
    .from("pre_orders")
    .insert({
      store_id: storeId,
      title: "PO Ongkir Flat",
      status: "open",
      closes_at: new Date(Date.now() + 86_400_000).toISOString(),
      delivery_date: new Date(Date.now() + 2 * 86_400_000)
        .toISOString()
        .slice(0, 10),
      shipping_mode: "flat",
      shipping_flat_fee: 10000,
    })
    .select()
    .single();
  poId = po!.id;
  await admin
    .from("po_items")
    .insert({ pre_order_id: poId, product_id: product!.id, price: 50000 });
});

test.afterAll(async () => {
  if (storeId) await admin.from("stores").delete().eq("id", storeId);
});

test("flat delivery fee counts at checkout and payment info shows after ordering", async ({
  page,
}) => {
  await page.goto(`/${SLUG}`);
  await expect(page).toHaveURL(new RegExp(poId));
  await page.getByRole("button", { name: "Tambah" }).click();
  await page.getByRole("link", { name: "Lanjut" }).click();

  await page.getByLabel("Nama").fill("Ongkir Tes");
  await page.getByLabel("Nomor WhatsApp").fill("0812-3456-7890");
  await page.getByText("Diantar", { exact: true }).click();
  await expect(
    page.getByText("Ongkir Rp 10.000, sudah termasuk di total."),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^Pesan ?Rp 60\.000$/ }),
  ).toBeVisible();
  await page.getByLabel("Alamat pengantaran").fill("Jl. Melati 5");
  await page.getByRole("button", { name: /^Pesan/ }).click();

  await expect(page.getByText("Pesanan tercatat")).toBeVisible();
  // Ongkir sudah pasti: tidak ada "Diinfokan via WA".
  await expect(page.getByText("Diinfokan via WA")).toHaveCount(0);
  await expect(page.getByText("Rp 60.000").first()).toBeVisible();

  const pay = page.getByRole("region", { name: "Cara bayar" });
  await expect(pay).toContainText("Total tagihan");
  await expect(pay).toContainText("Rp 60.000");
  await expect(pay).toContainText("BCA 1234 5678 90 a.n. Toko Ongkir");
  await expect(
    pay.getByRole("button", { name: "Salin 1234 5678 90" }),
  ).toBeVisible();

  const wa = page.getByRole("link", { name: "Kirim ke WhatsApp owner" });
  const href = decodeURIComponent((await wa.getAttribute("href")) ?? "");
  expect(href).toContain("Ongkir: Rp 10.000");
  expect(href).toContain("*Total: Rp 60.000*");
});
