import { expect, test, type Page } from "@playwright/test";

// Butuh Supabase lokal dengan seed demo (`npm run db -- db reset`).
async function signIn(page: Page) {
  await page.goto("/masuk");
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

test("login password can be shown and hidden without submitting", async ({
  page,
}) => {
  await page.goto("/masuk");
  const password = page.getByLabel("Kata sandi");
  await expect(password).toHaveAttribute("type", "password");

  await page.getByRole("button", { name: "Tampilkan sandi" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await expect(
    page.getByRole("button", { name: "Sembunyikan sandi" }),
  ).toHaveAttribute("aria-pressed", "true");
  // Tombol mata tidak mengirim formulir.
  await expect(page).toHaveURL(/\/masuk$/);

  await page.getByRole("button", { name: "Sembunyikan sandi" }).click();
  await expect(password).toHaveAttribute("type", "password");
});

test("change-password fields can be shown and hidden", async ({ page }) => {
  await signIn(page);
  await page.goto("/dashboard/toko");
  const next = page.locator("#new_password");
  const confirm = page.locator("#confirm_password");
  await expect(next).toHaveAttribute("type", "password");
  await expect(confirm).toHaveAttribute("type", "password");

  await page.getByRole("button", { name: "Tampilkan sandi" }).first().click();
  await expect(next).toHaveAttribute("type", "text");
  await expect(confirm).toHaveAttribute("type", "password");
});
