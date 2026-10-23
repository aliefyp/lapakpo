import { expect, test } from "@playwright/test";

// Butuh Supabase lokal dengan seed demo (`npm run db -- db reset`).
const RANGE_PO = "/dapur-demo/44444444-0000-0000-0000-000000000002";

test("store page lists open POs and links to the menu", async ({ page }) => {
  await page.goto("/dapur-demo");
  await expect(page.getByText("Dapur Demo").first()).toBeVisible();
  await page.getByRole("link", { name: /PO Harian/i }).click();
  await expect(page).toHaveURL(new RegExp(RANGE_PO));
  await expect(
    page.getByRole("heading", { level: 1, name: /PO Harian/i }),
  ).toBeVisible();
});

test("customer picks a date, fills the cart and keeps it after reload", async ({
  page,
}) => {
  await page.goto(RANGE_PO);

  const chips = page.getByRole("list").first().getByRole("link");
  await chips.nth(1).click();
  await expect(page).toHaveURL(/tanggal=\d{4}-\d{2}-\d{2}/);
  await expect(chips.nth(1)).toHaveAttribute("aria-current", "date");

  await page.getByRole("button", { name: "Tambah" }).first().click();
  await page.getByRole("button", { name: /Tambah Risoles/ }).click();
  await expect(page.getByText("2 item")).toBeVisible();
  await expect(page.getByText("Rp 90.000")).toBeVisible();

  await page.reload();
  await expect(page.getByText("2 item")).toBeVisible();
  await expect(page.getByRole("link", { name: "Lanjut" })).toHaveAttribute(
    "href",
    /\/pesan\?tanggal=\d{4}-\d{2}-\d{2}$/,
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
