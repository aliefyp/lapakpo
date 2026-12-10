import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import QRCode from "qrcode";
import { crc16, parseQris, qrisAmount } from "../../src/lib/domain/qris";

// Butuh Supabase lokal dengan seed demo (`npm run db -- db reset`).
const STORE_ID = "22222222-2222-2222-2222-222222222222";
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  process.env.SUPABASE_SECRET_KEY ??
    "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz",
  { auth: { persistSession: false } },
);

const tlv = (tag: string, value: string) =>
  `${tag}${String(value.length).padStart(2, "0")}${value}`;
const STATIC = (() => {
  const body =
    tlv("00", "01") +
    tlv("01", "11") +
    tlv("26", tlv("00", "ID.CO.QRIS.WWW") + tlv("01", "936009150000000010")) +
    tlv("51", tlv("00", "ID.CO.QRIS.WWW") + tlv("02", "ID1020000000010")) +
    tlv("52", "5411") +
    tlv("53", "360") +
    tlv("58", "ID") +
    tlv("59", "DAPUR DEMO") +
    tlv("60", "SURAKARTA") +
    tlv("61", "57133") +
    "6304";
  return body + crc16(body);
})();

test.afterAll(async () => {
  await admin
    .from("stores")
    .update({ payment_qris_path: null, payment_qris_payload: null })
    .eq("id", STORE_ID);
});

test("owner uploads a QRIS and the customer scans the amount of the bill", async ({
  page,
}) => {
  await page.goto("/masuk");
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);

  // Gambar yang bukan QRIS ditolak dengan penjelasan.
  await page.goto("/dashboard/toko");
  await page.waitForLoadState("networkidle");
  const upload = page.locator('input[type="file"]').last();
  await upload.setInputFiles({
    name: "bukan-qris.png",
    mimeType: "image/png",
    buffer: await QRCode.toBuffer("https://contoh.com/menu", { width: 400 }),
  });
  await expect(
    page.getByRole("alert").filter({ hasText: "Kode QRIS tidak terbaca" }),
  ).toBeVisible();

  await upload.setInputFiles({
    name: "qris.png",
    mimeType: "image/png",
    buffer: await QRCode.toBuffer(STATIC, { width: 600, margin: 4 }),
  });
  await expect(page.getByText("QRIS terbaca (DAPUR DEMO)")).toBeVisible();
  await expect(page.getByText("Mengunggah…")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Hapus foto" })).toHaveCount(1);
  await page.getByRole("button", { name: "Simpan pengaturan" }).click();
  await expect(page.locator("[data-toast-host]")).toContainText(
    "Pengaturan tersimpan.",
  );
  const { data: store } = await admin
    .from("stores")
    .select("payment_qris_payload")
    .eq("id", STORE_ID)
    .single();
  expect(store?.payment_qris_payload).toBe(STATIC);

  // Contoh Budi: ambil sendiri, DP Rp 50.000 dari Rp 135.000, ongkir 0 → sisa Rp 85.000.
  const { data: order } = await admin
    .from("orders")
    .select("code, access_token")
    .eq("customer_name", "Contoh Budi")
    .single();
  await page.goto(
    `/dapur-demo/pesanan/${order!.code}?t=${order!.access_token}`,
  );
  await expect(
    page.getByRole("img", { name: /^QRIS Dapur Demo, nominal Rp 85\.000/ }),
  ).toBeVisible();

  // Contoh Rina: diantar, ongkir belum diisi → tidak ada QRIS sama sekali sampai ongkir terisi.
  const { data: rina } = await admin
    .from("orders")
    .select("code, access_token")
    .eq("customer_name", "Contoh Rina")
    .single();
  await page.goto(`/dapur-demo/pesanan/${rina!.code}?t=${rina!.access_token}`);
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Tunggu kabar itu sebelum membayar" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Cara bayar" })).toHaveCount(
    0,
  );
  await expect(page.getByRole("img", { name: /^QRIS Dapur Demo/ })).toHaveCount(
    0,
  );

  await page.goto(
    `/dapur-demo/pesanan/${order!.code}?t=${order!.access_token}`,
  );
  const pay = page.getByRole("region", { name: "Cara bayar" });
  await expect(
    pay.getByRole("img", { name: "QRIS", exact: true }),
  ).toBeVisible();
  await expect(pay).toContainText("DAPUR DEMO");
  await expect(pay).toContainText("NMID ID1020000000010");
  const save = pay.getByRole("link", { name: "Simpan QRIS" });
  await expect(save).toHaveAttribute("download", /^qris-.+\.png$/);
  expect((await save.boundingBox())!.height).toBeGreaterThanOrEqual(44);

  // Baca kembali QR yang tampil: harus QRIS dinamis dengan nominal sisa tagihan.
  await page.addScriptTag({
    path: join(process.cwd(), "node_modules/jsqr/dist/jsQR.js"),
  });
  const decoded = await page.evaluate(async () => {
    const img = document.querySelector<HTMLImageElement>(
      'img[alt^="QRIS Dapur Demo, nominal"]',
    )!;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    const { data, width, height } = ctx.getImageData(
      0,
      0,
      canvas.width,
      canvas.height,
    );
    return (
      window as unknown as {
        jsQR: (
          d: Uint8ClampedArray,
          w: number,
          h: number,
        ) => { data: string } | null;
      }
    ).jsQR(data, width, height)?.data;
  });
  expect(decoded).toBeTruthy();
  expect(parseQris(decoded!)).toEqual({
    kind: "dynamic",
    merchant: "DAPUR DEMO",
    nmid: "ID1020000000010",
  });
  expect(qrisAmount(decoded!)).toBe(85000);
});
