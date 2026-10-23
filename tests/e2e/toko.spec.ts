import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

// Butuh Supabase lokal dengan seed demo (`npm run db -- db reset`).
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  process.env.SUPABASE_SECRET_KEY ??
    "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz",
  { auth: { persistSession: false } },
);
const STORE = "22222222-2222-2222-2222-222222222222";

async function signIn(page: Page) {
  await page.goto("/masuk");
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

test.afterAll(async () => {
  await admin
    .from("stores")
    .update({
      name: "Dapur Demo",
      slug: "dapur-demo",
      theme_key: "krem-klasik",
    })
    .eq("id", STORE);
});

test("owner updates store settings and the storefront follows", async ({
  page,
}) => {
  await signIn(page);
  await page
    .getByRole("navigation", { name: "Menu owner" })
    .getByRole("link", { name: "Toko" })
    .click();
  await expect(page.getByLabel("Nama toko")).toHaveValue("Dapur Demo");

  await page.getByLabel("Link toko").fill("dashboard");
  await page.getByRole("button", { name: "Simpan pengaturan" }).click();
  await expect(page.getByText("Link ini sudah dipakai sistem")).toBeVisible();

  await page.getByLabel("Nama toko").fill("Dapur Demo Ceria");
  await page.getByLabel("Link toko").fill("dapur-demo-ceria");
  await page.getByText("Ceria", { exact: true }).click();
  await page.getByRole("button", { name: "Simpan pengaturan" }).click();
  await expect(page.getByRole("status")).toHaveText("Pengaturan tersimpan.");

  await page.goto("/dapur-demo-ceria");
  await expect(page.getByText("Dapur Demo Ceria").first()).toBeVisible();
  await expect(page.locator("[data-theme]").first()).toHaveAttribute(
    "data-theme",
    "ceria",
  );
  await page.goto("/dapur-demo");
  await expect(
    page.getByRole("heading", { name: "Halaman tidak ditemukan" }),
  ).toBeVisible();
});

test("the owner app can be installed", async ({ request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest).toMatchObject({
    name: "Larisin",
    start_url: "/dashboard",
    display: "standalone",
  });
  for (const icon of manifest.icons)
    expect((await request.get(icon.src)).ok()).toBe(true);
});
