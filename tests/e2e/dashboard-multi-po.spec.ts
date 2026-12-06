import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

// Butuh Supabase lokal dengan seed demo (`npm run db -- db reset`).
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  process.env.SUPABASE_SECRET_KEY ??
    "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz",
  { auth: { persistSession: false } },
);

const STORE_ID = "22222222-2222-2222-2222-222222222222";
const BROWNIES = "44444444-0000-0000-0000-000000000001";
const RISOLES = "44444444-0000-0000-0000-000000000002";

async function signIn(page: Page) {
  await page.goto("/masuk");
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

test.afterAll(async () => {
  await admin.from("pre_orders").update({ status: "draft" }).eq("id", BROWNIES);
  await admin.from("pre_orders").update({ status: "open" }).eq("id", RISOLES);
  await admin.from("stores").update({ multi_po: false }).eq("id", STORE_ID);
});

test("dashboard lists every open Pre Order, not only one", async ({ page }) => {
  await admin.from("stores").update({ multi_po: true }).eq("id", STORE_ID);
  await admin
    .from("pre_orders")
    .update({
      status: "open",
      closes_at: new Date(Date.now() + 2 * 86_400_000).toISOString(),
    })
    .eq("id", BROWNIES);

  await signIn(page);
  const section = page.getByRole("region", {
    name: "Pre Order yang sedang buka",
  });
  await expect(
    section.getByRole("link", { name: /PO Risoles & Bolu/ }),
  ).toBeVisible();
  await expect(
    section.getByRole("link", { name: /PO Brownies & Nastar/ }),
  ).toBeVisible();
});
