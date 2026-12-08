import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

// Butuh Supabase lokal dengan seed demo (`npm run db -- db reset`). Server tes tidak memakai API key
// Google Maps, jadi titik diambil dari lokasi perangkat (geolokasi palsu dari Playwright).
const RISOLES_PO = "44444444-0000-0000-0000-000000000002";
const STORE_ID = "22222222-2222-2222-2222-222222222222";
const STORE_POINT = { latitude: -6.914744, longitude: 107.60981 };
const HOME_POINT = { latitude: -6.902481, longitude: 107.618813 };
const pointUrl = (p: { latitude: number; longitude: number }) =>
  `https://www.google.com/maps/search/?api=1&query=${p.latitude},${p.longitude}`;

const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  process.env.SUPABASE_SECRET_KEY ??
    "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz",
  { auth: { persistSession: false } },
);

test.describe.configure({ mode: "serial" });
test.use({ permissions: ["geolocation"] });

test.afterAll(async () => {
  await admin.from("orders").delete().like("customer_name", "% Titik");
  await admin.from("customers").delete().like("name", "% Titik");
  await admin
    .from("stores")
    .update({
      pickup_lat: null,
      pickup_lng: null,
      pickup_maps_url: "https://maps.google.com/?q=-6.2,106.8",
    })
    .eq("id", STORE_ID);
});

async function signIn(page: Page) {
  await page.goto("/masuk");
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

async function toCheckout(page: Page) {
  await page.goto(`/dapur-demo/${RISOLES_PO}`);
  await page
    .getByRole("button", { name: /^Tambah / })
    .first()
    .click();
  await page.getByRole("link", { name: "Lanjut" }).click();
  await expect(
    page.getByRole("heading", { name: "Data pemesan" }),
  ).toBeVisible();
}

test("owner marks the store's pickup point", async ({ page, context }) => {
  await context.setGeolocation(STORE_POINT);
  await signIn(page);
  await page.goto("/dashboard/toko");
  const point = page.getByRole("group", {
    name: "Titik lokasi toko (opsional)",
  });
  await expect(point).toContainText("link Google Maps lama");
  await point
    .getByRole("button", { name: "Pakai lokasi saya sekarang" })
    .click();
  await expect(point).toContainText("Titik lokasi tersimpan");
  await page.getByRole("button", { name: "Simpan pengaturan" }).click();
  await expect(page.locator("[data-toast-host]")).toContainText(
    "Pengaturan tersimpan.",
  );

  // Pemesan yang ambil sendiri dibawa tepat ke titik toko, bukan link lama.
  await toCheckout(page);
  await page.getByText("Ambil sendiri", { exact: true }).click();
  await expect(
    page.getByRole("link", { name: "Buka di Google Maps" }),
  ).toHaveAttribute("href", pointUrl(STORE_POINT));
});

test("customer pins the delivery address", async ({ page, context }) => {
  await context.setGeolocation(HOME_POINT);
  await page.setExtraHTTPHeaders({ "x-forwarded-for": "203.0.113.77" });
  await toCheckout(page);
  await page.getByLabel("Nama").fill("Sari Titik");
  await page.getByLabel("Nomor WhatsApp").fill("0812-7777-0001");
  await page.getByText("Diantar", { exact: true }).click();
  await page.getByLabel("Alamat pengantaran").fill("Jl. Dago 10");
  const point = page.getByRole("group", { name: "Titik lokasi (opsional)" });
  await point
    .getByRole("button", { name: "Pakai lokasi saya sekarang" })
    .click();
  await expect(point).toContainText("Titik lokasi tersimpan");
  await expect(point.getByRole("link", { name: "Lihat" })).toHaveAttribute(
    "href",
    pointUrl(HOME_POINT),
  );
  await page.getByRole("button", { name: /^Pesan/ }).click();

  await expect(page.getByText("Pesanan tercatat")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Lihat titik lokasi" }),
  ).toHaveAttribute("href", pointUrl(HOME_POINT));
  const wa = page.getByRole("link", { name: "Kirim ke WhatsApp owner" });
  expect(decodeURIComponent((await wa.getAttribute("href")) ?? "")).toContain(
    `Titik: ${pointUrl(HOME_POINT)}`,
  );

  const { data } = await admin
    .from("orders")
    .select("address_lat, address_lng")
    .eq("customer_name", "Sari Titik")
    .single();
  expect(data).toEqual({
    address_lat: HOME_POINT.latitude,
    address_lng: HOME_POINT.longitude,
  });

  // Titik diingat untuk pesanan berikutnya, dan bisa dihapus.
  await toCheckout(page);
  await page.getByText("Diantar", { exact: true }).click();
  const again = page.getByRole("group", { name: "Titik lokasi (opsional)" });
  await expect(again).toContainText("Titik lokasi tersimpan");
  await again.getByRole("button", { name: "Hapus" }).click();
  await expect(
    again.getByRole("button", { name: "Pakai lokasi saya sekarang" }),
  ).toBeVisible();
});

test("owner opens the customer's point from the delivery list", async ({
  page,
}) => {
  await signIn(page);
  await page.goto(`/dashboard/po/${RISOLES_PO}?tab=delivery`);
  const row = page.getByRole("listitem").filter({ hasText: "Sari Titik" });
  await expect(row.getByRole("link", { name: "Buka Maps" })).toHaveAttribute(
    "href",
    pointUrl(HOME_POINT),
  );
});
