import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

// Butuh Supabase lokal dengan seed demo (`npm run db -- db reset`): Contoh Rina dan Contoh Budi.
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  process.env.SUPABASE_SECRET_KEY ??
    "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz",
  { auth: { persistSession: false } },
);

const RINA_WA = "6281300000001";
let original: { address: string | null; address_note: string | null };

async function signIn(page: Page) {
  await page.goto("/masuk");
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  const { data } = await admin
    .from("customers")
    .select("address, address_note")
    .eq("wa", RINA_WA)
    .single();
  original = data!;
});

test.afterAll(async () => {
  await admin.from("customers").update(original).eq("wa", RINA_WA);
});

test("owner finds a customer by name or number and sees the order count", async ({
  page,
}) => {
  await signIn(page);
  await page.getByRole("link", { name: "Pelanggan" }).click();
  await expect(page.getByRole("heading", { name: "Pelanggan" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Contoh Rina/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Contoh Budi/ })).toBeVisible();

  await page.getByLabel("Cari pelanggan").fill("rina");
  await page.getByRole("button", { name: "Cari" }).click();
  await expect(page.getByRole("link", { name: /Contoh Rina/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Contoh Budi/ })).toHaveCount(0);

  // 0813-…, +62 813… dan 62813… sama saja.
  await page.getByLabel("Cari pelanggan").fill("0813-0000-0002");
  await page.getByRole("button", { name: "Cari" }).click();
  await expect(page.getByRole("link", { name: /Contoh Budi/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Contoh Rina/ })).toHaveCount(0);

  await page.getByLabel("Cari pelanggan").fill("zzz");
  await page.getByRole("button", { name: "Cari" }).click();
  await expect(page.getByText("Tidak ada pelanggan yang cocok")).toBeVisible();
});

test("owner fixes a customer and starts an order with the data filled in", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/dashboard/pelanggan");
  await page.getByRole("link", { name: /Contoh Rina/ }).click();
  await expect(page.getByLabel("Nomor WhatsApp")).toHaveAttribute(
    "readonly",
    "",
  );
  await expect(
    page.getByRole("heading", { name: "Riwayat pesanan" }),
  ).toBeVisible();

  await page.locator("#name").fill("");
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(page.getByText("Isi nama pelanggan.")).toBeVisible();

  await page.locator("#name").fill("Contoh Rina");
  await page.getByLabel("Alamat (opsional)").fill("Jl. Melati 9 (tes)");
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(page).toHaveURL(/\/dashboard\/pelanggan$/);
  await expect(page.getByText("Pelanggan tersimpan.")).toBeVisible();

  await page.getByRole("link", { name: /Contoh Rina/ }).click();
  await expect(page.getByLabel("Alamat (opsional)")).toHaveValue(
    "Jl. Melati 9 (tes)",
  );
  await page.getByRole("link", { name: "Catat pesanan" }).click();
  await expect(
    page.getByRole("heading", { name: "Pesanan manual" }),
  ).toBeVisible();
  await expect(page.getByRole("textbox", { name: /^Nama/ })).toHaveValue(
    "Contoh Rina",
  );
  await expect(page.getByLabel("Nomor WhatsApp")).toHaveValue("0813-0000-0001");
  await expect(page.getByLabel("Diantar")).toBeChecked();
  await expect(page.getByLabel("Alamat pengantaran")).toHaveValue(
    "Jl. Melati 9 (tes)",
  );
});
