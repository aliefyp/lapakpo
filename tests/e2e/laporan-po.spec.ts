import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

// Butuh Supabase lokal dengan seed demo (`npm run db -- db reset`).
const RISOLES_PO = "44444444-0000-0000-0000-000000000002";
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  process.env.SUPABASE_SECRET_KEY ??
    "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz",
  { auth: { persistSession: false } },
);

test.afterAll(async () => {
  const { data } = await admin
    .from("po_items")
    .select("id")
    .eq("pre_order_id", RISOLES_PO);
  await admin
    .from("po_item_costs")
    .delete()
    .in(
      "po_item_id",
      (data ?? []).map((i) => i.id),
    );
});

test("owner sets a PO's own cost and reads the PO report", async ({ page }) => {
  await page.goto("/masuk");
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);

  await page.goto(`/dashboard/po/${RISOLES_PO}`);
  await expect(page.getByText("Yang harus dibuat")).toHaveCount(0);

  await page.goto(`/dashboard/po/${RISOLES_PO}?tab=produksi`);
  await expect(page.getByRole("button", { name: "Salin rekap" })).toBeVisible();
  await expect(page.getByRole("region", { name: /Unduh Excel/ })).toHaveCount(
    0,
  );

  await page.goto(`/dashboard/po/${RISOLES_PO}?tab=laporan`);
  const profit = page.getByRole("region", { name: "Laba kotor" });
  await expect(profit).toContainText("151.000");
  const menus = page.getByRole("region", { name: /Penjualan per menu/ });
  await expect(menus).toContainText("5 terjual dari 15");
  await expect(page.getByRole("region", { name: "Pembayaran" })).toContainText(
    "245.000",
  );
  await expect(page.getByRole("region", { name: /Unduh Excel/ })).toBeVisible();

  // HPP risoles naik 34.000 → 40.000 hanya di PO ini: laba turun 5 × 6.000.
  await page.goto(`/dashboard/po/${RISOLES_PO}/ubah`);
  const hpp = page.getByLabel("Modal per porsi (HPP) di PO ini").first();
  await hpp.fill("40000");
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(page).toHaveURL(/\/dashboard\/po$/);
  await page.goto(`/dashboard/po/${RISOLES_PO}?tab=laporan`);
  await expect(profit).toContainText("121.000");
});
