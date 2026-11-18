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

async function signIn(page: Page) {
  await page.goto("/masuk");
  await page.getByText("Sudah punya akun dengan kata sandi?").click();
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await page.goto(`/dashboard/po/${RISOLES_PO}`);
}

test.describe.configure({ mode: "serial" });
test.afterAll(async () => {
  await admin.from("orders").delete().like("customer_name", "Pak Joko%");
  await admin.from("customers").delete().like("name", "Pak Joko%");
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

  // Menu yang dipilih terkumpul di ringkasan sebelum tagihan, dan bisa dihapus dari sana.
  const summary = page.getByRole("region", { name: "Ringkasan pesanan" });
  await expect(summary).toContainText("Risoles Mayo (isi 10)");
  await expect(summary).toContainText("1 × Rp 45.000");
  await expect(page.getByText("1 menu · 1 porsi dipilih")).toBeVisible();
  await summary
    .getByRole("button", { name: /^Hapus Risoles Mayo \(isi 10\)/ })
    .click();
  await expect(summary).toContainText("Belum ada menu dipilih.");
  await page
    .getByRole("button", { name: "Tambah Risoles Mayo (isi 10)" })
    .click();
  await expect(summary).toContainText("1 × Rp 45.000");

  await page.getByLabel("Nama").fill("Pak Joko");
  await page.getByLabel("Nomor WhatsApp").fill("0815 5555 0000");
  await page.getByText("Diantar", { exact: true }).click();
  await page.getByLabel("Alamat pengantaran").fill("Jl. Kenanga 5");
  await page.getByLabel("Ongkir", { exact: true }).fill("8000");
  await expect(page.getByText("Rp 53.000")).toBeVisible();
  await page.getByRole("button", { name: "Simpan pesanan" }).click();

  await expect(page).toHaveURL(`/dashboard/po/${RISOLES_PO}`);
  const card = page.getByRole("article", { name: /Pak Joko/ });
  await expect(card).toContainText("Rp 53.000");
  await expect(
    card.getByRole("button", { name: "Tandai Diproses" }),
  ).toBeVisible();
});

test("owner edits items, payment and status of an order", async ({ page }) => {
  await signIn(page);
  const joko = page.getByRole("article", { name: /Pak Joko/ });
  // Detail kartu dilipat; Ubah ada di dalamnya.
  await joko.getByRole("button", { name: /^Pak Joko/ }).click();
  await joko.getByRole("link", { name: "Ubah" }).click();
  await expect(page.getByLabel("Nama")).toHaveValue("Pak Joko");

  await page.getByRole("button", { name: "Tambah Bolu Pandan" }).click();
  await page.getByLabel("Pembayaran", { exact: true }).selectOption("dp");
  await page.getByLabel("Jumlah DP").fill("20000");
  await page.getByLabel("Status pesanan").selectOption("siap");
  await expect(page.getByText("Rp 123.000")).toBeVisible();
  await page.getByRole("button", { name: "Simpan perubahan" }).click();

  await expect(page).toHaveURL(`/dashboard/po/${RISOLES_PO}`);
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

test("owner opens a printable invoice from an order", async ({ page }) => {
  await signIn(page);
  const rina = page.getByRole("article", { name: /Contoh Rina/ });
  await rina.getByRole("button", { name: /^Contoh Rina/ }).click();
  await rina.getByRole("link", { name: "Invoice Contoh Rina" }).click();
  await expect(page).toHaveURL(/\/dashboard\/pesanan\/[0-9a-f-]{36}\/invoice$/);
  const invoice = page.getByRole("article", { name: /^Invoice #/ });
  await expect(invoice).toContainText("Contoh Rina");
  await expect(invoice).toContainText("Risoles Mayo (isi 10)");
  await expect(invoice).toContainText("bitbaki.com");
  await expect(
    page.getByRole("button", { name: "Cetak invoice" }),
  ).toBeVisible();
  // Ongkir antar belum diisi: owner diingatkan sebelum mengirim invoice.
  await expect(page.getByText(/^Ongkir belum diisi, jadi total/)).toBeVisible();
});

test("owner records a payment from the order card and can undo it", async ({
  page,
}) => {
  await signIn(page);
  const card = page.getByRole("article", { name: /Contoh Rina/ });
  await card
    .getByRole("button", { name: /^Belum bayar\. Catat pembayaran/ })
    .click();
  const panel = page.getByRole("dialog", {
    name: "Catat pembayaran Contoh Rina",
  });
  await panel.getByRole("button", { name: "QRIS" }).click();
  await panel.getByRole("button", { name: /^Lunas · Rp/ }).click();
  await expect(page.getByText("Contoh Rina dicatat Lunas.")).toBeVisible();
  await expect(card.getByRole("button", { name: /^Lunas\./ })).toBeVisible();

  await page.getByRole("button", { name: "Urungkan" }).click();
  await expect(
    card.getByRole("button", { name: /^Belum bayar\./ }),
  ).toBeVisible();

  // DP dengan jumlahnya, lalu kembalikan ke data awal.
  await card.getByRole("button", { name: /^Belum bayar\./ }).click();
  await panel.getByLabel("Jumlah DP").fill("50000");
  await panel.getByRole("button", { name: "Simpan DP" }).click();
  await expect(
    card.getByRole("button", { name: /^DP · sisa Rp 110\.000\./ }),
  ).toBeVisible();
  await card.getByRole("button", { name: /^DP · sisa/ }).click();
  await panel
    .getByRole("button", { name: "Kembalikan ke Belum bayar" })
    .click();
  await expect(
    card.getByRole("button", { name: /^Belum bayar\./ }),
  ).toBeVisible();
});

test("owner fills in a missing shipping fee from the order card", async ({
  page,
}) => {
  await signIn(page);
  const card = page.getByRole("article", { name: /Contoh Rina/ });
  await expect(card).toContainText("Rp 160.000");
  await card.getByRole("button", { name: /^Ongkir belum diisi/ }).click();
  const panel = page.getByRole("dialog", { name: "Isi ongkir Contoh Rina" });
  await panel.getByRole("textbox", { name: "Ongkir" }).fill("15000");
  await panel.getByRole("button", { name: "Simpan" }).click();
  await expect(
    page.getByText("Ongkir Contoh Rina dicatat Rp 15.000."),
  ).toBeVisible();
  await expect(card).toContainText("Rp 175.000");
  await expect(
    card.getByRole("button", { name: /^Ongkir belum diisi/ }),
  ).toHaveCount(0);

  await page.getByRole("button", { name: "Urungkan" }).click();
  await expect(
    card.getByRole("button", { name: /^Ongkir belum diisi/ }),
  ).toBeVisible();
  await expect(card).toContainText("Rp 160.000");
});

test("owner prints the invoice as a thermal receipt and the size is remembered", async ({
  page,
}) => {
  await signIn(page);
  const rina = page.getByRole("article", { name: /Contoh Rina/ });
  await rina.getByRole("button", { name: /^Contoh Rina/ }).click();
  await rina.getByRole("link", { name: "Invoice Contoh Rina" }).click();
  await page.getByRole("link", { name: "Struk 58 mm" }).click();

  const receipt = page.getByRole("article", { name: /^Struk #/ });
  await expect(receipt).toContainText("Risoles Mayo (isi 10)");
  await expect(receipt).toContainText("2 x 45.000");
  await expect(receipt).toContainText("TOTAL");
  await expect(receipt).toContainText("bitbaki.com");
  await expect(page.getByRole("button", { name: "Cetak struk" })).toBeVisible();

  // Membuka invoice lagi langsung memakai ukuran terakhir.
  await page.goto(page.url().replace(/\?.*$/, ""));
  await expect(page).toHaveURL(/ukuran=58/);
  await page.getByRole("link", { name: "A4" }).click();
  await expect(page).toHaveURL(/ukuran=a4/);
  await expect(page.getByRole("article", { name: /^Invoice #/ })).toBeVisible();
});

test("owner refreshes the board to see an order that just came in", async ({
  page,
}) => {
  await signIn(page);
  await expect(page.getByRole("article", { name: /Refresh Tes/ })).toHaveCount(
    0,
  );

  // Pesanan baru masuk dari link toko sementara papan sedang terbuka.
  const { data: item } = await admin
    .from("po_items")
    .select("id")
    .eq("pre_order_id", RISOLES_PO)
    .is("quota", null)
    .limit(1)
    .single();
  const { data: result } = await admin.rpc("create_order", {
    p_pre_order_id: RISOLES_PO,
    p_customer_name: "Refresh Tes",
    p_customer_wa: "6281299998888",
    p_fulfillment: "pickup",
    p_address: "",
    p_address_note: "",
    p_time_note: "",
    p_notes: "",
    p_items: [{ po_item_id: item!.id, qty: 1 }],
    p_idempotency_key: crypto.randomUUID(),
  });
  expect(result).toMatchObject({ ok: true });

  await page.getByRole("button", { name: "Muat ulang" }).click();
  await expect(
    page.getByRole("article", { name: /Refresh Tes/ }),
  ).toBeVisible();
  // Di HP jamnya hanya untuk pembaca layar; tetap diumumkan lewat aria-live.
  await expect(page.getByText(/^Diperbarui \d{2}\.\d{2}$/)).toHaveCount(1);
  await admin.from("orders").delete().eq("customer_name", "Refresh Tes");
  await admin.from("customers").delete().eq("name", "Refresh Tes");
});
