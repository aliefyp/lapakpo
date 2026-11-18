import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

// Butuh Supabase lokal dengan seed demo (`npm run db -- db reset`): add-on "Taburan keju"
// (+Rp 5.000) terpasang ke Bolu Pandan (Rp 70.000) di PO Risoles & Bolu.
const RISOLES_PO = "44444444-0000-0000-0000-000000000002";

const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  process.env.SUPABASE_SECRET_KEY ??
    "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz",
  { auth: { persistSession: false } },
);

test.describe.configure({ mode: "serial" });
test.afterAll(async () => {
  await admin.from("orders").delete().eq("customer_name", "Addon Tes");
  await admin.from("customers").delete().eq("name", "Addon Tes");
  await admin.from("addons").delete().eq("name", "Mentai Tes");
});

async function signIn(page: Page) {
  await page.goto("/masuk");
  await page.getByText("Sudah punya akun dengan kata sandi?").click();
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

test("owner creates an add-on, attaches it to a menu and deletes it", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/dashboard/menu?tab=addon");
  const seeded = page.getByRole("listitem").filter({ hasText: "Taburan keju" });
  await expect(seeded).toContainText("+Rp 5.000");
  await expect(seeded).toContainText("Dipakai di 1 menu");

  await page.getByRole("link", { name: "Tambah add-on" }).click();
  await page.getByLabel("Nama add-on").fill("Mentai Tes");
  await page.getByLabel("Harga tambahan").fill("4000");
  // Brownies ada di PO draf, jadi halaman pemesan tes lain tidak terpengaruh.
  await page.getByLabel("Brownies Panggang").check();
  await page.getByRole("button", { name: "Simpan add-on" }).click();

  await expect(page).toHaveURL(/\/dashboard\/menu\?tab=addon$/);
  const created = page
    .getByRole("listitem")
    .filter({ hasText: "Mentai Tes" })
    .filter({ visible: true });
  await expect(created).toContainText("+Rp 4.000");
  await expect(created).toContainText("Dipakai di 1 menu");

  // Pemasangan juga terlihat dari sisi menu.
  await page.getByRole("link", { name: "Menu", exact: true }).first().click();
  await expect(
    page
      .getByRole("listitem")
      .filter({ hasText: "Brownies Panggang" })
      .filter({ visible: true }),
  ).toContainText("Add-on: Mentai Tes");

  await page.goto("/dashboard/menu?tab=addon");
  await page.getByRole("link", { name: /^Mentai Tes/ }).click();
  await expect(
    page.getByRole("heading", { name: "Ubah add-on" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Hapus add-on" }).click();
  await page.getByRole("button", { name: "Ya, hapus" }).click();
  await expect(page).toHaveURL(/\/dashboard\/menu\?tab=addon$/);
  await expect(
    page.getByRole("listitem").filter({ hasText: "Mentai Tes" }),
  ).toHaveCount(0);
});

test("customer orders a menu with and without an add-on and the owner sees it", async ({
  page,
}) => {
  await page.goto(`/dapur-demo/${RISOLES_PO}`);
  const bolu = page.getByRole("listitem").filter({ hasText: "Bolu Pandan" });

  await bolu.getByRole("button", { name: "Tambah" }).click();
  const sheet = page.getByRole("dialog", {
    name: "Pilih tambahan Bolu Pandan",
  });
  await sheet.getByText("Taburan keju").click();
  await sheet.getByRole("button", { name: "Tambah jumlah" }).click();
  await sheet.getByRole("button", { name: /^Tambah · Rp 150\.000$/ }).click();
  await expect(sheet).toHaveCount(0);

  await bolu.getByRole("button", { name: "Tambah" }).click();
  await sheet.getByRole("button", { name: /^Tambah · Rp 70\.000$/ }).click();
  await expect(bolu).toContainText("3 di keranjang");
  await expect(page.getByText("Rp 220.000")).toBeVisible();

  await page.getByRole("link", { name: "Lanjut" }).click();
  await expect(page.getByText("+ Taburan keju")).toBeVisible();
  await expect(page.getByText("Rp 75.000 per porsi")).toBeVisible();
  await page.getByLabel("Nama").fill("Addon Tes");
  await page.getByLabel("Nomor WhatsApp").fill("0812-3456-7890");
  await page.getByText("Ambil sendiri", { exact: true }).click();
  await page.getByRole("button", { name: /^Pesan/ }).click();

  await expect(page.getByText("Pesanan tercatat")).toBeVisible();
  // Halaman checkout sebelumnya masih tersimpan tersembunyi di DOM.
  await expect(
    page.getByText("+ Taburan keju").filter({ visible: true }),
  ).toBeVisible();
  const wa = page.getByRole("link", { name: "Kirim ke WhatsApp owner" });
  const href = decodeURIComponent((await wa.getAttribute("href")) ?? "");
  expect(href).toContain("• Bolu Pandan × 2 = Rp 150.000\n   + Taburan keju");
  expect(href).toContain("• Bolu Pandan × 1 = Rp 70.000");

  await signIn(page);
  await page.goto(`/dashboard/po/${RISOLES_PO}`);
  const card = page.getByRole("article", { name: /Addon Tes/ });
  await expect(card).toContainText("Bolu Pandan + Taburan keju ×2");
  await expect(card).toContainText("Rp 220.000");

  await page.getByRole("link", { name: "Rekap produksi" }).click();
  const addons = page.getByRole("list", { name: "Add-on Bolu Pandan" });
  await expect(addons).toContainText("+ Taburan keju");
  await expect(addons).toContainText("2");
});
