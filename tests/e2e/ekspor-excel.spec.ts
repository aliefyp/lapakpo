import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import * as XLSX from "xlsx";

const STORE_ID = "22222222-2222-2222-2222-222222222222";
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  process.env.SUPABASE_SECRET_KEY ??
    "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz",
  { auth: { persistSession: false } },
);

async function signIn(page: Page) {
  await page.goto("/masuk");
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

// Butuh Supabase lokal dengan seed demo (`npm run db -- db reset`): pesanan Contoh Rina dan
// Contoh Budi di PO bulan ini, serta riwayat tiga bulan sebelumnya.

test("owner downloads the period's orders as Excel", async ({ page }) => {
  await page.goto("/masuk");
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);

  await page.goto("/dashboard/laporan?rentang=3");
  const card = page.getByRole("region", { name: /Unduh Excel/ });
  await expect(card).toContainText("dari semua PO");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    card.getByRole("link", { name: "Unduh Excel" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(
    /^pesanan-dapur-demo-\d{4}-\d{2}_\d{4}-\d{2}\.xlsx$/,
  );

  const book = XLSX.read(await readFile(await download.path()));
  expect(book.SheetNames).toEqual(["Per PO", "Pesanan", "Item"]);
  const rows = (name: string) =>
    XLSX.utils.sheet_to_json<Record<string, unknown>>(book.Sheets[name]);

  const pesanan = rows("Pesanan");
  const rina = pesanan.find((r) => r.Pemesan === "Contoh Rina");
  expect(rina).toMatchObject({ "Cara terima": expect.any(String) });
  expect(typeof rina?.Total).toBe("number");
  expect(rows("Item").length).toBeGreaterThanOrEqual(pesanan.length);

  const perPo = rows("Per PO");
  const total = perPo.at(-1);
  expect(total?.PO).toBe("Total");
  const live = pesanan.filter((r) => r.Status !== "Batal");
  expect(total?.Pesanan).toBe(live.length);
  expect(total?.Omzet).toBe(live.reduce((s, r) => s + (r.Total as number), 0));
});

test("owner downloads one PO's orders as Excel", async ({ page }) => {
  await page.goto("/masuk");
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);

  await page.goto(
    "/dashboard/po/44444444-0000-0000-0000-000000000002?tab=rekap",
  );
  const card = page.getByRole("region", { name: /Unduh Excel/ });
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    card.getByRole("link", { name: "Unduh Excel" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe(
    "pesanan-dapur-demo-po-risoles-bolu.xlsx",
  );

  const book = XLSX.read(await readFile(await download.path()));
  const pesanan = XLSX.utils.sheet_to_json<Record<string, unknown>>(
    book.Sheets.Pesanan,
  );
  expect(pesanan.length).toBeGreaterThan(0);
  expect(new Set(pesanan.map((r) => r.PO))).toEqual(
    new Set(["PO Risoles & Bolu"]),
  );
  expect(pesanan.map((r) => r.Pemesan)).toContain("Contoh Rina");
});

test.describe("paket Gratis", () => {
  test.beforeAll(async () => {
    await admin.from("stores").update({ plan: "gratis" }).eq("id", STORE_ID);
  });
  test.afterAll(async () => {
    await admin.from("stores").update({ plan: "pro" }).eq("id", STORE_ID);
  });

  test("a free store sees Pro report parts locked and cannot export", async ({
    page,
  }) => {
    await signIn(page);
    // Rentang 3 bulan diminta lewat URL, tapi toko Gratis tetap melihat 1 bulan.
    await page.goto("/dashboard/laporan?rentang=3");
    await expect(page.getByRole("link", { name: "3 bulan" })).toHaveCount(0);
    await expect(page.getByText("Laba dan margin di paket PRO")).toBeVisible();
    await expect(page.getByText(/^Dibandingkan dengan/)).toHaveCount(0);
    const card = page.getByRole("region", { name: /Unduh Excel/ });
    await expect(card).toContainText("Tersedia di paket PRO");
    await expect(card.getByRole("link")).toHaveCount(0);

    await page
      .getByRole("navigation", { name: "Bagian laporan" })
      .getByRole("link", { name: /Menu/ })
      .click();
    await expect(
      page.getByRole("region", { name: "Laporan menu" }),
    ).toContainText("Tersedia di paket PRO");

    const res = await page.request.get("/dashboard/laporan/ekspor");
    expect(res.status()).toBe(403);
    const po = await page.request.get(
      "/dashboard/po/44444444-0000-0000-0000-000000000002/ekspor",
    );
    expect(po.status()).toBe(403);
  });
});
