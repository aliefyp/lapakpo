import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

// Butuh Supabase lokal dengan seed demo (`npm run db -- db reset`).
const RISOLES_PO = "44444444-0000-0000-0000-000000000002";

const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  process.env.SUPABASE_SECRET_KEY ??
    "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz",
  { auth: { persistSession: false } },
);

test.describe.configure({ mode: "serial" });
// Pesanan tes masuk ke PO demo; hapus supaya tes dashboard tetap melihat data demo saja.
test.afterAll(async () => {
  await admin.from("orders").delete().like("customer_name", "% Tes");
  await admin.from("customers").delete().like("name", "% Tes");
});

async function addRisoles(page: Page, times: number) {
  await page.goto(`/dapur-demo/${RISOLES_PO}`);
  await page
    .getByRole("button", { name: /^Tambah / })
    .first()
    .click();
  for (let i = 1; i < times; i++)
    await page.getByRole("button", { name: /Tambah Risoles/ }).click();
  await page.getByRole("link", { name: "Lanjut" }).click();
  await expect(
    page.getByRole("heading", { name: "Data pemesan" }),
  ).toBeVisible();
}

test("customer places a delivery order and sends it to WhatsApp", async ({
  page,
}) => {
  await addRisoles(page, 2);
  await expect(page.getByText("Rp 90.000").first()).toBeVisible();

  await page.getByLabel("Nama").fill("Rina Tes");
  await page.getByLabel("Nomor WhatsApp").fill("0812-3456-7890");
  await page.getByText("Diantar", { exact: true }).click();
  await page.getByLabel("Alamat pengantaran").fill("Jl. Mawar 2, RT 3");
  await page.getByLabel("Patokan (opsional)").fill("pagar hijau");
  await page.getByRole("button", { name: /^Pesan/ }).click();

  await expect(page).toHaveURL(
    /\/dapur-demo\/pesanan\/[2-9A-Z]{5}\?t=[0-9a-f]{32}/,
  );
  await expect(page.getByText("Pesanan tercatat")).toBeVisible();
  const wa = page.getByRole("link", { name: "Kirim ke WhatsApp owner" });
  const href = decodeURIComponent((await wa.getAttribute("href")) ?? "");
  expect(href).toContain("https://wa.me/6281234567890?text=");
  expect(href).toContain("Risoles Mayo (isi 10) × 2");
  expect(href).toContain("Diantar ke: Jl. Mawar 2, RT 3 (pagar hijau)");
  // Ongkir antar belum ada: pemesan diberi tahu akan dikabari lewat WhatsApp.
  await expect(page.getByText("Diinfokan via WA")).toBeVisible();
  await expect(
    page.getByText(
      /Dapur Demo akan menginfokan ongkir dan total akhirnya lewat WhatsApp ke 0812-3456-7890\. Tunggu kabar itu sebelum membayar/,
    ),
  ).toBeVisible();

  // Keranjang dikosongkan setelah pesanan berhasil.
  await page.goto(`/dapur-demo/${RISOLES_PO}`);
  await expect(page.getByRole("link", { name: "Lanjut" })).toHaveCount(0);

  // Data pemesan diingat untuk pesanan berikutnya.
  await addRisoles(page, 1);
  await expect(page.getByLabel("Nama")).toHaveValue("Rina Tes");
});

test("checkout explains missing fields", async ({ page }) => {
  await addRisoles(page, 1);
  await page.getByLabel("Nama").fill("");
  await page.getByLabel("Nomor WhatsApp").fill("12345");
  await page.getByRole("button", { name: /^Pesan/ }).click();
  await expect(page.getByText("Isi nama pemesan.")).toBeVisible();
  await expect(page.getByText(/Nomor WhatsApp belum benar/)).toBeVisible();
  await expect(
    page.getByText("Pilih ambil sendiri atau diantar."),
  ).toBeVisible();

  // Isian tetap ada setelah ditolak, dan pesan error hilang begitu kolomnya diperbaiki.
  await expect(page.getByLabel("Nomor WhatsApp")).toHaveValue("12345");
  await page.getByLabel("Nama").fill("Rina");
  await expect(page.getByText("Isi nama pemesan.")).toHaveCount(0);
  await expect(page.getByText(/Nomor WhatsApp belum benar/)).toBeVisible();
});

test("quota shortfall offers to adjust the cart", async ({ page }) => {
  const { data: item } = await admin
    .from("po_items")
    .select("id, quota")
    .eq("pre_order_id", RISOLES_PO)
    .not("quota", "is", null)
    .single();
  const { data: usage } = await admin.rpc("po_item_usage", {
    p_pre_order_id: RISOLES_PO,
  });
  const used =
    (usage as { po_item_id: string; used: number }[] | null)?.find(
      (u) => u.po_item_id === item!.id,
    )?.used ?? 0;
  const remaining = item!.quota! - used;

  await page.goto(`/dapur-demo/${RISOLES_PO}`);
  await page.evaluate(
    ([po, id, qty]) =>
      localStorage.setItem(`larisin:cart:${po}`, JSON.stringify({ [id]: qty })),
    [RISOLES_PO, item!.id, remaining + 1] as const,
  );
  await page.goto(`/dapur-demo/${RISOLES_PO}/pesan`);
  await page.getByLabel("Nama").fill("Budi Tes");
  await page.getByLabel("Nomor WhatsApp").fill("081211112222");
  await page.getByText("Ambil sendiri", { exact: true }).click();
  await expect(
    page.getByText("Jl. Contoh No. 1, Kecamatan Demo"),
  ).toBeVisible();
  await page.getByRole("button", { name: /^Pesan/ }).click();

  await expect(page.getByText("Sebagian menu sudah tidak cukup")).toBeVisible();
  await expect(
    page.getByText(`Risoles Mayo (isi 10): sisa ${remaining}`),
  ).toBeVisible();
  await page.getByRole("button", { name: "Sesuaikan ke sisa kuota" }).click();
  // Ringkasan memakai stepper per baris; keranjang format lama ({ id: qty }) tetap terbaca.
  await expect(
    page.locator('section[aria-labelledby="ringkasan"] output').first(),
  ).toHaveText(String(remaining));
});

test("a cart line for a menu no longer in the PO does not block the order", async ({
  page,
}) => {
  const { data: item } = await admin
    .from("po_items")
    .select("id")
    .eq("pre_order_id", RISOLES_PO)
    .not("quota", "is", null)
    .single();
  await page.goto(`/dapur-demo/${RISOLES_PO}`);
  // Mis. sisa keranjang dari sebelum menu dilepas dari PO (atau data demo di-reset).
  await page.evaluate(
    ([po, id]) =>
      localStorage.setItem(
        `larisin:cart:${po}`,
        JSON.stringify({ [id]: 1, "00000000-0000-0000-0000-000000000000": 2 }),
      ),
    [RISOLES_PO, item!.id] as const,
  );
  await page.goto(`/dapur-demo/${RISOLES_PO}/pesan`);
  await page.getByLabel("Nama").fill("Lama Tes");
  await page.getByLabel("Nomor WhatsApp").fill("081233334444");
  await page.getByText("Ambil sendiri", { exact: true }).click();
  await page.getByRole("button", { name: /^Pesan/ }).click();
  await expect(page.getByText("Pesanan tercatat")).toBeVisible();
});

test("closed PO sends the customer to the owner", async ({ page }) => {
  await addRisoles(page, 1);
  await admin
    .from("pre_orders")
    .update({ status: "closed" })
    .eq("id", RISOLES_PO);
  try {
    await page.getByLabel("Nama").fill("Sari Tes");
    await page.getByLabel("Nomor WhatsApp").fill("081233334444");
    await page.getByText("Ambil sendiri", { exact: true }).click();
    await page.getByRole("button", { name: /^Pesan/ }).click();
    await expect(page.getByText("PO ini sudah ditutup")).toBeVisible();
    const ask = page.getByRole("link", { name: "Tanya owner via WhatsApp" });
    expect(
      decodeURIComponent((await ask.getAttribute("href")) ?? ""),
    ).toContain("tapi PO-nya sudah tutup");
  } finally {
    await admin
      .from("pre_orders")
      .update({ status: "open" })
      .eq("id", RISOLES_PO);
  }
});
