import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import * as XLSX from "xlsx";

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
