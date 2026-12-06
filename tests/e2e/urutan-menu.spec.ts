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
const PREFIX = "Tes Geser";

test.describe.configure({ mode: "serial" });

async function cleanUp() {
  await admin.from("products").delete().like("name", `${PREFIX}%`);
  await admin.from("categories").delete().like("name", `${PREFIX}%`);
}
test.beforeAll(cleanUp);
test.afterAll(cleanUp);

async function login(page: Page) {
  await page.goto("/masuk");
  await page.getByText("Sudah punya akun dengan kata sandi?").click();
  await page.getByLabel("Email").fill("owner@demo.larisin.id");
  await page.getByLabel("Kata sandi").fill("demo12345");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

/** Angkat dengan Spasi, pindah dengan panah, lepas dengan Spasi (sensor papan ketik). */
async function keyboardDrag(page: Page, handleName: string, keys: string[]) {
  const handle = page.getByRole("button", { name: handleName });
  await handle.focus();
  await page.keyboard.press("Space");
  // Sensor memasang pendengar panah sesaat setelah mengangkat.
  await page.waitForTimeout(300);
  for (const key of keys) {
    await page.keyboard.press(key);
    await page.waitForTimeout(300);
  }
  await page.keyboard.press("Space");
}

test("owner reorders categories by dragging", async ({ page }) => {
  // Sort besar supaya kedua kategori di bawah kategori demo lain, dan berurutan A lalu B.
  const { data } = await admin
    .from("categories")
    .insert([
      { store_id: STORE_ID, name: `${PREFIX} A`, sort: 9001 },
      { store_id: STORE_ID, name: `${PREFIX} B`, sort: 9002 },
    ])
    .select("id, name");
  expect(data).toHaveLength(2);

  await login(page);
  await page.goto("/dashboard/menu?tab=kategori");
  const items = page
    .getByRole("listitem")
    .filter({ hasText: PREFIX })
    .filter({ visible: true });
  await expect(items.first()).toContainText(`${PREFIX} A`);

  await keyboardDrag(page, `Geser ${PREFIX} A`, ["ArrowDown"]);
  await expect(page.getByText("Urutan kategori tersimpan.")).toBeVisible();
  await expect(items.first()).toContainText(`${PREFIX} B`);

  // Tersimpan di database dan bertahan setelah dimuat ulang.
  const { data: rows } = await admin
    .from("categories")
    .select("name, sort")
    .like("name", `${PREFIX}%`)
    .order("sort");
  expect(rows?.map((r) => r.name)).toEqual([`${PREFIX} B`, `${PREFIX} A`]);
  await page.reload();
  await expect(items.first()).toContainText(`${PREFIX} B`);
});

test("owner drags a menu into another category", async ({ page }) => {
  const { data: categories } = await admin
    .from("categories")
    .select("id, name")
    .like("name", `${PREFIX}%`);
  // Tes sebelumnya menaruh B di atas A; B yang pertama dilewati pointer, jadi B tujuannya.
  const target = categories!.find((c) => c.name === `${PREFIX} B`)!;
  const { data: product } = await admin
    .from("products")
    .insert({
      store_id: STORE_ID,
      name: `${PREFIX} Menu`,
      base_price: 10000,
      sort: 9000,
    })
    .select("id")
    .single();

  await login(page);
  await page.goto("/dashboard/menu");
  const section = page.getByRole("region", { name: `${PREFIX} B` });
  await expect(section).toContainText("Geser menu ke sini");

  // Seret dengan mouse dari pegangan menu ke kategori yang masih kosong.
  const handle = page.getByRole("button", { name: `Geser ${PREFIX} Menu` });
  await handle.scrollIntoViewIfNeeded();
  const from = (await handle.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await section.scrollIntoViewIfNeeded();
  const to = (await section.boundingBox())!;
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, {
    steps: 15,
  });
  await page.mouse.up();

  await expect(page.getByText("Susunan menu tersimpan.")).toBeVisible();
  await expect
    .poll(async () => {
      const { data } = await admin
        .from("products")
        .select("category_id")
        .eq("id", product!.id)
        .single();
      return data?.category_id;
    })
    .toBe(target.id);

  // Bertahan setelah dimuat ulang: kini tampil di bawah kategori barunya.
  await page.reload();
  await expect(
    page
      .getByRole("region", { name: `${PREFIX} B` })
      .getByText(`${PREFIX} Menu`),
  ).toBeVisible();
});
