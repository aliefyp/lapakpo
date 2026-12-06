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
const OWNER = "11111111-1111-1111-1111-111111111111";
const RISOLES_PO = "44444444-0000-0000-0000-000000000002";

test.describe.configure({ mode: "serial" });

test.afterEach(async () => {
  await admin.from("push_subscriptions").delete().eq("store_id", STORE);
});

test.afterAll(async () => {
  await admin.from("orders").delete().like("customer_name", "% Notif");
  await admin.from("customers").delete().like("name", "% Notif");
});

/** Chromium headless tidak punya layanan push; langganan dan izinnya dipalsukan di browser. */
async function fakePush(page: Page, permission = "default") {
  await page.addInitScript((permission) => {
    Object.defineProperty(Notification, "permission", {
      get: () => permission,
    });
    const sub = (endpoint: string) => ({
      endpoint,
      toJSON: () => ({
        endpoint,
        keys: { p256dh: "BKey_-123", auth: "auth_-123" },
      }),
      unsubscribe: async () => {
        localStorage.removeItem("fake-endpoint");
        return true;
      },
    });
    const current = () => {
      const endpoint = localStorage.getItem("fake-endpoint");
      return endpoint ? sub(endpoint) : null;
    };
    PushManager.prototype.getSubscription = async () =>
      current() as unknown as PushSubscription | null;
    PushManager.prototype.subscribe = async () => {
      const endpoint = `https://push.example/${crypto.randomUUID()}`;
      localStorage.setItem("fake-endpoint", endpoint);
      return current() as unknown as PushSubscription;
    };
    Notification.requestPermission = async () => "granted";
  }, permission);
}

async function signIn(page: Page) {
  await page.goto("/masuk");
  await page.getByText("Sudah punya akun dengan kata sandi?").click();
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

const toasts = (page: Page) => page.locator("[data-toast-host]");
const rows = async () =>
  (await admin.from("push_subscriptions").select("*").eq("store_id", STORE))
    .data ?? [];

test("owner turns notifications on from the dashboard and off in Toko", async ({
  page,
}) => {
  await fakePush(page);
  await signIn(page);

  await expect(
    page.getByRole("heading", { name: "Aktifkan notifikasi pesanan baru" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Aktifkan notifikasi" }).click();
  await expect(toasts(page)).toContainText("Notifikasi pesanan baru aktif.");
  await expect(
    page.getByRole("heading", { name: "Aktifkan notifikasi pesanan baru" }),
  ).toBeHidden();

  const saved = await rows();
  expect(saved).toHaveLength(1);
  expect(saved[0]).toMatchObject({
    user_id: OWNER,
    device_label: "Chrome di Android",
  });

  // Sudah aktif: kartu tidak muncul lagi walau halaman dimuat ulang.
  await page.reload();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Aktifkan notifikasi pesanan baru" }),
  ).toBeHidden();

  await page.goto("/dashboard/toko");
  const section = page.getByRole("region", { name: "Notifikasi" });
  await expect(section.getByText("Aktif", { exact: true })).toBeVisible();
  await section.getByRole("button", { name: "Matikan" }).click();
  await expect(toasts(page)).toContainText(
    "Notifikasi dimatikan di perangkat ini.",
  );
  await expect(
    section.getByRole("button", { name: "Aktifkan notifikasi" }),
  ).toBeVisible();
  expect(await rows()).toHaveLength(0);
});

test("the dashboard prompt can be dismissed and stays hidden", async ({
  page,
}) => {
  await fakePush(page);
  await signIn(page);
  const prompt = page.getByRole("heading", {
    name: "Aktifkan notifikasi pesanan baru",
  });
  await expect(prompt).toBeVisible();
  await page.getByRole("button", { name: "Nanti" }).click();
  await expect(prompt).toBeHidden();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(prompt).toBeHidden();
  expect(await rows()).toHaveLength(0);
});

test("a blocked browser gets instructions instead of a button", async ({
  page,
}) => {
  await fakePush(page, "denied");
  await signIn(page);
  await expect(
    page.getByRole("heading", { name: "Aktifkan notifikasi pesanan baru" }),
  ).toBeVisible();
  await expect(
    page.getByText(/Notifikasi diblokir di browser ini/),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Aktifkan notifikasi" }),
  ).toHaveCount(0);
});

test("owner removes another device from Toko", async ({ page }) => {
  await admin.from("push_subscriptions").insert({
    store_id: STORE,
    user_id: OWNER,
    endpoint: "https://push.example/hp-lama",
    p256dh: "BKey_-123",
    auth: "auth_-123",
    device_label: "Safari di iPhone",
  });
  await fakePush(page);
  await signIn(page);
  await page.goto("/dashboard/toko");
  const section = page.getByRole("region", { name: "Notifikasi" });
  await expect(section.getByText("Safari di iPhone")).toBeVisible();
  await section.getByRole("button", { name: "Hapus" }).click();
  await expect(toasts(page)).toContainText("Perangkat dihapus.");
  await expect(section.getByText("Safari di iPhone")).toBeHidden();
  expect(await rows()).toHaveLength(0);
});

test("checkout still succeeds when the push cannot be delivered", async ({
  page,
}) => {
  // Endpoint yang tidak bisa dijangkau: pengiriman gagal, pesanan tetap tercatat.
  await admin.from("push_subscriptions").insert({
    store_id: STORE,
    user_id: OWNER,
    endpoint: "https://127.0.0.1:1/tidak-ada",
    p256dh:
      "BDijK7_7T9_epqgPqqaANV5JJnELRiVWyNkuqDB8RZt8cE8oD_ZSMmkTJ_mLtLfMsG7-OqOv33QkAjEVzKJaQQc",
    auth: "AAAAAAAAAAAAAAAAAAAAAA",
    device_label: "HP mati",
  });
  // IP sendiri supaya tidak ikut kena batas pesanan per IP dari tes checkout lain.
  await page.setExtraHTTPHeaders({ "x-forwarded-for": "203.0.113.77" });
  await page.goto(`/dapur-demo/${RISOLES_PO}`);
  await page
    .getByRole("button", { name: /^Tambah / })
    .first()
    .click();
  await page.getByRole("link", { name: "Lanjut" }).click();
  await page.getByLabel("Nama").fill("Budi Notif");
  await page.getByLabel("Nomor WhatsApp").fill("0812-3456-7891");
  await page.getByText("Ambil sendiri", { exact: true }).click();
  await page.getByRole("button", { name: /^Pesan/ }).click();
  await expect(page.getByText("Pesanan tercatat")).toBeVisible();
});
