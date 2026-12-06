import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

// Butuh Supabase lokal dengan seed demo (`npm run db -- db reset`).
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  process.env.SUPABASE_SECRET_KEY ??
    "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz",
  { auth: { persistSession: false } },
);

const RISOLES_PO = "/dapur-demo/44444444-0000-0000-0000-000000000002";
const RISOLES = "33333333-0000-0000-0000-000000000003";
const PHOTO = "toko/22222222-2222-2222-2222-222222222222/menu-tes-lightbox.png";

test.describe.configure({ mode: "serial" });
test.beforeAll(async () => {
  // Foto kecil (1x1 PNG) untuk satu menu demo; dihapus lagi setelah tes.
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  );
  const { error: uploadError } = await admin.storage
    .from("toko")
    .upload(
      PHOTO.replace(/^toko\//, "22222222-2222-2222-2222-222222222222/"),
      png,
      {
        contentType: "image/png",
        upsert: true,
      },
    );
  if (uploadError) throw uploadError;
  await admin.from("products").update({ photo_path: PHOTO }).eq("id", RISOLES);
});
test.afterAll(async () => {
  await admin.from("products").update({ photo_path: null }).eq("id", RISOLES);
  await admin.storage
    .from("toko")
    .remove(["22222222-2222-2222-2222-222222222222/menu-tes-lightbox.png"]);
});

test("foto menu dibuka lebih besar lalu ditutup", async ({ page }) => {
  await page.goto(RISOLES_PO);
  const dialog = page.getByRole("dialog", {
    name: "Foto Risoles Mayo (isi 10)",
  });
  await expect(dialog).toBeHidden();

  await page
    .getByRole("button", { name: "Lihat foto Risoles Mayo (isi 10)" })
    .click();
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("img", { name: "Risoles Mayo (isi 10)" }),
  ).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  // Ketuk tombol tutup juga menutup lightbox.
  await page
    .getByRole("button", { name: "Lihat foto Risoles Mayo (isi 10)" })
    .click();
  await dialog.getByRole("button", { name: "Tutup foto" }).click();
  await expect(dialog).toBeHidden();
});
