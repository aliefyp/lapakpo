import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

// Butuh Supabase lokal dengan seed demo (`npm run db -- db reset`): PO Brownies & Nastar (draf)
// punya dua tanggal antar/ambil, 5 dan 6 hari lagi.
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  process.env.SUPABASE_SECRET_KEY ??
    "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz",
  { auth: { persistSession: false } },
);

const STORE_ID = "22222222-2222-2222-2222-222222222222";
const BROWNIES = "44444444-0000-0000-0000-000000000001";

test.describe.configure({ mode: "serial" });

function shortDate(offset: number) {
  const d = new Date();
  // Tanggal kalender Jakarta, sama dengan current_date di seed (UTC+7).
  const today = new Date(d.getTime() + 7 * 3_600_000);
  const day = new Date(
    Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      today.getUTCDate() + offset,
    ),
  );
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(day);
}

async function signIn(page: Page) {
  await page.goto("/masuk");
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

test.beforeAll(async () => {
  await admin.from("stores").update({ plan: "pro" }).eq("id", STORE_ID);
  await admin
    .from("pre_orders")
    .update({
      status: "open",
      closes_at: new Date(Date.now() + 2 * 86_400_000).toISOString(),
    })
    .eq("id", BROWNIES);
});

test.afterAll(async () => {
  await admin.from("orders").delete().eq("pre_order_id", BROWNIES);
  await admin.from("customers").delete().like("name", "% Tanggal");
  await admin.from("pre_orders").update({ status: "draft" }).eq("id", BROWNIES);
  await admin.from("stores").update({ plan: "pro" }).eq("id", STORE_ID);
});

test("customer picks one of the delivery dates", async ({ page }) => {
  // IP sendiri supaya batas 5 pesanan per 10 menit tidak terpakai tes checkout lain.
  await page.setExtraHTTPHeaders({ "x-forwarded-for": "203.0.113.99" });
  await page.goto(`/dapur-demo/${BROWNIES}`);
  await expect(
    page.getByText(`${shortDate(5)} / ${shortDate(6)}`),
  ).toBeVisible();
  await page
    .getByRole("button", { name: /^Tambah / })
    .first()
    .click();
  await page.getByRole("link", { name: "Lanjut" }).click();

  await page.getByLabel("Nama").fill("Wulan Tanggal");
  await page.getByLabel("Nomor WhatsApp").fill("0812-9999-0001");
  await page.getByText("Ambil sendiri", { exact: true }).click();
  await page.getByRole("button", { name: /^Pesan/ }).click();
  await expect(
    page.getByText("Pilih tanggal antar/ambil.", { exact: true }),
  ).toBeVisible();

  await page
    .getByRole("group", { name: "Tanggal antar/ambil" })
    .getByRole("radio", { name: shortDate(6) })
    .check({ force: true });
  await page.getByRole("button", { name: /^Pesan/ }).click();
  await expect(page.getByText("Pesanan tercatat")).toBeVisible();

  const { data } = await admin
    .from("orders")
    .select("delivery_date")
    .eq("pre_order_id", BROWNIES)
    .single();
  const { data: po } = await admin
    .from("pre_orders")
    .select("delivery_dates")
    .eq("id", BROWNIES)
    .single();
  expect(data?.delivery_date).toBe(po?.delivery_dates[1]);
});

test("owner filters a Pre Order by date and cannot drop a chosen date", async ({
  page,
}) => {
  await signIn(page);
  await page.goto(`/dashboard/po/${BROWNIES}`);
  const days = page.getByRole("navigation", { name: "Tanggal antar/ambil" });
  await days.getByRole("link", { name: new RegExp(shortDate(5)) }).click();
  await expect(page).toHaveURL(/tanggal=/);
  await expect(page.getByText(/Belum ada pesanan untuk/)).toBeVisible();

  await days.getByRole("link", { name: new RegExp(shortDate(6)) }).click();
  await expect(page.getByText("Wulan Tanggal").first()).toBeVisible();
  await page.getByRole("link", { name: "Produksi", exact: true }).click();
  await expect(page).toHaveURL(/tab=produksi/);
  await expect(page).toHaveURL(/tanggal=/);
  await expect(page.getByText(`kirim ${shortDate(6)}.`)).toBeVisible();

  // Tanggal yang sudah dipilih pemesan tidak bisa dihapus dari PO.
  await page.goto(`/dashboard/po/${BROWNIES}/ubah`);
  await page.getByRole("button", { name: "Hapus tanggal 2" }).click();
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(
    page.getByText(/Ada pesanan yang sudah memilih tanggal yang dihapus/),
  ).toBeVisible();
});
