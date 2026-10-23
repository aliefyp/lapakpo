import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

// Butuh Supabase lokal dengan seed demo (`npm run db -- db reset`).
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  process.env.SUPABASE_SECRET_KEY ??
    "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz",
  { auth: { persistSession: false } },
);
const RINA = "55555555-0000-0000-0000-000000000001";

async function signIn(page: Page) {
  await page.goto("/masuk");
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

test("guests are sent to the login page and wrong passwords are explained", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/masuk$/);
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("salah");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(
    page.getByText(/Email atau kata sandi belum cocok/),
  ).toBeVisible();
});

test("owner sees the PO delivered next and advances an order", async ({
  page,
}) => {
  await admin.from("orders").update({ status: "baru" }).eq("id", RINA);
  await signIn(page);

  // Default: PO dengan tanggal kirim terdekat. Draf tanpa pesanan tidak muncul.
  await expect(
    page.getByRole("heading", { level: 1, name: "PO Risoles & Bolu" }),
  ).toBeVisible();
  await expect(page.getByText(/^· Dibuka sampai /)).toBeVisible();
  await expect(page.getByText("PO Brownies & Nastar")).toHaveCount(0);

  await expect(page.getByText("3 pesanan · 2 antar · 1 ambil")).toBeVisible();
  const card = page.getByRole("article", { name: /Contoh Rina/ });
  await expect(card).toContainText("Ongkir belum diisi");
  await card.getByRole("button", { name: "Tandai Dikonfirmasi" }).click();
  await expect(
    card.getByRole("button", { name: "Tandai Diproses" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: /^Baru/ })).toHaveCount(0);

  // Tap yang keliru bisa dibatalkan.
  await card.getByRole("button", { name: "Kembalikan ke Baru" }).click();
  await expect(
    card.getByRole("button", { name: "Tandai Dikonfirmasi" }),
  ).toBeVisible();

  await admin.from("orders").update({ status: "baru" }).eq("id", RINA);
});

test("production recap and delivery list can be copied", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await signIn(page);

  await page.getByRole("link", { name: "Rekap produksi" }).click();
  await expect(page.getByRole("button", { name: "Salin rekap" })).toBeVisible();
  const recap = page
    .getByRole("listitem")
    .filter({ hasText: "Risoles Mayo (isi 10)" });
  await expect(recap).toContainText("5");
  await page.getByRole("button", { name: "Salin rekap" }).click();
  await expect(page.getByText("Tersalin")).toBeVisible();
  const recapText = await page.evaluate(() => navigator.clipboard.readText());
  expect(recapText).toContain("*Rekap produksi PO Risoles & Bolu*");
  expect(recapText).toContain("• Risoles Mayo (isi 10): 5");

  await page.getByRole("link", { name: "Antar & ambil" }).click();
  await expect(page.getByText("Jl. Mawar 2, RT 03/RW 04")).toBeVisible();
  await page.getByRole("button", { name: "Salin daftar antar" }).click();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain("1. Contoh Rina (0813-0000-0001)");
  expect(text).toContain("*Ambil sendiri*");
  expect(text).not.toContain("Contoh Dewi");
});

test("owner signs out", async ({ page }) => {
  await signIn(page);
  await page.getByRole("button", { name: "Keluar" }).click();
  await expect(page).toHaveURL(/\/masuk$/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/masuk$/);
});
