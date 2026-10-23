import { expect, test } from "@playwright/test";

// Butuh Supabase lokal dengan seed demo (`npm run db -- db reset`).
const RISOLES_PO = "/dapur-demo/44444444-0000-0000-0000-000000000002";

test("store page lists open POs and links to the menu", async ({ page }) => {
  await page.goto("/dapur-demo");
  await expect(page.getByText("Dapur Demo").first()).toBeVisible();
  await page.getByRole("link", { name: /PO Risoles & Bolu/i }).click();
  await expect(page).toHaveURL(new RegExp(RISOLES_PO));
  await expect(
    page.getByRole("heading", { level: 1, name: /PO Risoles & Bolu/i }),
  ).toBeVisible();
});

test("customer fills the cart and keeps it after reload", async ({ page }) => {
  await page.goto(RISOLES_PO);
  await expect(page.getByText(/^Kirim /)).toBeVisible();

  await page.getByRole("button", { name: "Tambah" }).first().click();
  await page.getByRole("button", { name: /Tambah Risoles/ }).click();
  await expect(page.getByText("2 item")).toBeVisible();
  await expect(page.getByText("Rp 90.000")).toBeVisible();

  await page.reload();
  await expect(page.getByText("2 item")).toBeVisible();
  await expect(page.getByRole("link", { name: "Lanjut" })).toHaveAttribute(
    "href",
    /\/pesan$/,
  );

  await page.getByRole("button", { name: /Kurangi Risoles/ }).click();
  await page.getByRole("button", { name: /Kurangi Risoles/ }).click();
  await expect(page.getByRole("link", { name: "Lanjut" })).toHaveCount(0);
});

test("unknown store shows a friendly not found page", async ({ page }) => {
  await page.goto("/toko-tidak-ada");
  await expect(
    page.getByRole("heading", { name: "Halaman tidak ditemukan" }),
  ).toBeVisible();
});
