import { expect, test } from "@playwright/test";

// Butuh Supabase lokal dengan seed demo (`npm run db -- db reset`).
test("owner picks every menu at once when creating a PO", async ({ page }) => {
  await page.goto("/masuk");
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);

  await page.goto("/dashboard/po/baru");
  const menus = page.getByRole("region", { name: "Menu PO" });
  const boxes = menus.getByRole("checkbox");
  await expect(boxes.first()).toBeVisible();
  const total = await boxes.count();
  expect(total).toBeGreaterThan(1);
  await expect(menus).toContainText(`0 dari ${total} menu dipilih`);

  await menus.getByRole("button", { name: "Pilih semua menu" }).click();
  await expect(menus).toContainText(`${total} dari ${total} menu dipilih`);
  for (let i = 0; i < total; i++) await expect(boxes.nth(i)).toBeChecked();

  // Satu dilepas: tombol tetap "Pilih semua" dan melengkapi yang kurang.
  await boxes.first().uncheck();
  await expect(menus).toContainText(`${total - 1} dari ${total} menu dipilih`);
  await menus.getByRole("button", { name: "Pilih semua menu" }).click();
  await expect(menus).toContainText(`${total} dari ${total} menu dipilih`);

  await menus.getByRole("button", { name: "Lepas semua menu" }).click();
  await expect(menus).toContainText(`0 dari ${total} menu dipilih`);
  for (let i = 0; i < total; i++) await expect(boxes.nth(i)).not.toBeChecked();
});
