import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

// Butuh Supabase lokal dengan seed demo dan Realtime menyala (`npm run db -- db reset`).
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  process.env.SUPABASE_SECRET_KEY ??
    "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz",
  { auth: { persistSession: false } },
);
const STORE = "22222222-2222-2222-2222-222222222222";
const RISOLES_PO = "44444444-0000-0000-0000-000000000002";

test.afterEach(async () => {
  await admin.from("orders").delete().like("customer_name", "% Live");
  await admin.from("customers").delete().like("name", "% Live");
});

async function signIn(page: Page) {
  await page.goto("/masuk");
  await page.getByText("Sudah punya akun dengan kata sandi?").click();
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

/** Pesanan lewat `create_order`, persis seperti checkout, tetapi dari luar browser owner. */
async function placeOrder(name: string) {
  const { data: item } = await admin
    .from("po_items")
    .select("id")
    .eq("pre_order_id", RISOLES_PO)
    .limit(1)
    .single();
  const { data, error } = await admin.rpc("create_order", {
    p_pre_order_id: RISOLES_PO,
    p_customer_name: name,
    p_customer_wa: "6281111111111",
    p_fulfillment: "pickup",
    p_address: "",
    p_address_note: "",
    p_time_note: "",
    p_notes: "",
    p_items: [{ po_item_id: item!.id, qty: 1, addon_ids: [] }],
    p_idempotency_key: crypto.randomUUID(),
  });
  if (error) throw error;
  expect((data as { ok: boolean }).ok).toBe(true);
}

/** Pesanan manual seperti dari form "+ Pesanan" owner: langsung Dikonfirmasi, source manual. */
async function placeManualOrder(name: string) {
  const [{ data: item }, { data: po }] = await Promise.all([
    admin
      .from("po_items")
      .select("id")
      .eq("pre_order_id", RISOLES_PO)
      .limit(1)
      .single(),
    admin
      .from("pre_orders")
      .select("delivery_date")
      .eq("id", RISOLES_PO)
      .single(),
  ]);
  const { error } = await admin.rpc("create_manual_order", {
    p_order: {
      store_id: STORE,
      pre_order_id: RISOLES_PO,
      customer_name: name,
      customer_wa: "6281111111111",
      fulfillment: "pickup",
      delivery_date: po!.delivery_date,
    },
    p_items: [{ po_item_id: item!.id, qty: 1 }],
  });
  if (error) throw error;
}

const newCount = async () =>
  (
    await admin
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("store_id", STORE)
      .eq("status", "baru")
  ).count ?? 0;

test("a new order shows up on the open dashboard without reloading", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  const before = await newCount();
  const toasts = page.locator("[data-toast-host]");
  const nav = page.getByRole("navigation", { name: "Menu owner" });

  // Beri waktu langganan Realtime tersambung sebelum pesanan dibuat.
  await page.waitForTimeout(2000);
  await placeOrder("Sari Live");

  await expect(toasts).toContainText("Pesanan baru dari Sari Live");
  await expect(
    nav.getByRole("link", { name: `(${before + 1} pesanan baru)` }),
  ).toBeVisible();

  // Tombol Lihat di toast membuka PO-nya.
  await toasts.getByRole("button", { name: "Lihat" }).click();
  await expect(page).toHaveURL(new RegExp(`/dashboard/po/${RISOLES_PO}$`));
});

test("a manual order refreshes the page but gives no toast", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  const { count } = await admin
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("pre_order_id", RISOLES_PO)
    .neq("status", "batal");
  await page.waitForTimeout(2000);
  await placeManualOrder("Tono Live");

  // Kartu PO yang dibuka ikut bertambah, tanpa memuat ulang halaman dan tanpa toast.
  await expect(
    page.getByText(`${(count ?? 0) + 1} pesanan`, { exact: true }),
  ).toBeVisible();
  await expect(page.locator("[data-toast-host]")).not.toContainText(
    "Pesanan baru dari",
  );
});
