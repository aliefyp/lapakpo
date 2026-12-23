import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

// Butuh Supabase lokal dengan seed demo (`npm run db -- db reset`).
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  process.env.SUPABASE_SECRET_KEY ??
    "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz",
  { auth: { persistSession: false } },
);

const PO = "44444444-0000-0000-0000-000000000002";
const STORE_ID = "22222222-2222-2222-2222-222222222222";

test.afterAll(async () => {
  const { data } = await admin
    .from("pre_orders")
    .select("banner_path")
    .eq("id", PO)
    .single();
  await admin.from("pre_orders").update({ banner_path: null }).eq("id", PO);
  if (data?.banner_path)
    await admin.storage
      .from("toko")
      .remove([data.banner_path.replace(/^toko\//, "")]);
});

/** PNG poster sederhana, digambar di peramban supaya tidak perlu berkas contoh. */
async function poster(page: Page) {
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 800;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#e8a33d";
    ctx.fillRect(0, 0, 1200, 800);
    ctx.fillStyle = "#3b1f0b";
    ctx.font = "bold 150px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PO DEMO", 600, 450);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  return Buffer.from(base64, "base64");
}

test("owner menambah banner PO, pemesan melihatnya, owner menghapusnya", async ({
  page,
}) => {
  await page.goto("/masuk");
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);

  await page.goto(`/dashboard/po/${PO}/ubah`);
  await page.waitForLoadState("networkidle");
  await page.locator('input[type="file"]').setInputFiles({
    name: "poster.png",
    mimeType: "image/png",
    buffer: await poster(page),
  });
  await expect(page.getByText("Ganti banner")).toBeVisible();
  await page.getByRole("button", { name: /^Simpan/ }).click();
  await expect(page).toHaveURL(/\/dashboard\/po$/);

  const { data } = await admin
    .from("pre_orders")
    .select("banner_path")
    .eq("id", PO)
    .single();
  expect(data?.banner_path).toMatch(
    new RegExp(`^toko/${STORE_ID}/banner-.+\\.webp$`),
  );

  await page.goto(`/dapur-demo/${PO}`);
  const open = page.getByRole("button", {
    name: "Lihat banner PO Risoles & Bolu",
  });
  await expect(open).toBeVisible();
  await page.waitForLoadState("networkidle");
  await open.click();
  const dialog = page.getByRole("dialog", { name: "Banner PO Risoles & Bolu" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Tutup banner" }).click();
  await expect(dialog).toBeHidden();

  await page.goto(`/dashboard/po/${PO}/ubah`);
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Hapus banner" }).click();
  await page.getByRole("button", { name: /^Simpan/ }).click();
  await expect(page).toHaveURL(/\/dashboard\/po$/);

  await page.goto(`/dapur-demo/${PO}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(open).toHaveCount(0);
});
