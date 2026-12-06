import { createClient } from "@supabase/supabase-js";
import { expect, test, type Browser, type Page } from "@playwright/test";

// Alur Google tidak bisa diotomasi. Yang diuji: akun baru bertoko draf (seperti hasil callback)
// mengisi onboarding, atau melewatinya, dan Dashboard tetap bisa dipakai.
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  process.env.SUPABASE_SECRET_KEY ??
    "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz",
  { auth: { persistSession: false } },
);

const created: string[] = [];

/** Membuka link toko sebagai tamu (tanpa sesi owner); `expected` bernilai nama toko bila terlihat. */
async function visitorOpens(
  browser: Browser,
  slug: string,
  expected: string | null,
) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(`/${slug}`);
  const missing = page.getByRole("heading", {
    name: "Halaman tidak ditemukan",
  });
  if (expected === null) await expect(missing).toBeVisible();
  else {
    await expect(page.getByText(expected).first()).toBeVisible();
    await expect(missing).toHaveCount(0);
  }
  await context.close();
}

async function newOwner(page: Page) {
  const email = `pilot-${crypto.randomUUID().slice(0, 8)}@contoh.id`;
  const { data } = await admin.auth.admin.createUser({
    email,
    password: "sementara1",
    email_confirm: true,
  });
  const id = data.user!.id;
  created.push(id);
  const suffix = crypto.randomUUID().slice(0, 5).replace(/-/g, "a");
  await admin
    .from("stores")
    .insert({ owner_id: id, name: "Toko Siti", slug: `toko-${suffix}` });
  await page.goto("/masuk");
  await page.getByText("Sudah punya akun dengan kata sandi?").click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Kata sandi").fill("sementara1");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  return id;
}

test.afterAll(async () => {
  for (const id of created) {
    await admin.from("stores").delete().eq("owner_id", id);
    await admin.auth.admin.deleteUser(id);
  }
});

test("halaman masuk menawarkan Google dan email", async ({ page }) => {
  await page.goto("/masuk");
  await expect(
    page.getByRole("button", { name: "Lanjut dengan Google" }),
  ).toBeVisible();
  await expect(page.getByLabel("Email")).toBeHidden();
  await page.getByText("Sudah punya akun dengan kata sandi?").click();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Kebijakan Privasi" }),
  ).toHaveAttribute("href", "/privasi");
});

test.describe("di browser dalam aplikasi", () => {
  test.use({
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.0",
  });

  test("tombol daftar menjelaskan cara membuka browser luar", async ({
    page,
  }) => {
    await page.goto("/daftar?dari=hero");
    await expect(page).toHaveURL(/\/masuk$/);
    await expect(
      page.getByRole("heading", { name: "Buka di Chrome atau Safari dulu" }),
    ).toBeVisible();
    await expect(page.getByText(/\/daftar$/)).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Salin link" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Lanjut dengan Google" }),
    ).toHaveCount(0);
  });
});

test("onboarding diisi sampai selesai", async ({ page, browser }) => {
  const id = await newOwner(page);
  await page.goto("/mulai");
  await expect(page.getByText("Langkah 1 dari 2")).toBeVisible();

  const name = page.getByLabel("Nama toko");
  await name.fill("Dapur Bu Siti");
  await expect(page.getByLabel("Link toko")).toHaveValue("dapur-bu-siti");
  await page.getByLabel("Link toko").fill("dashboard");
  await page.getByRole("button", { name: "Lanjut" }).click();
  await expect(page.getByText(/dipakai sistem/)).toBeVisible();

  const slug = `bu-siti-${id.slice(0, 6)}`;
  await page.getByLabel("Link toko").fill(slug);
  await page.getByRole("button", { name: "Lanjut" }).click();
  await expect(page.getByText("Langkah 2 dari 2")).toBeVisible();

  await page.getByRole("button", { name: "Simpan dan selesai" }).click();
  await expect(page.getByText(/Nomor WhatsApp belum benar/)).toBeVisible();
  await page.getByLabel("Nomor WhatsApp toko").fill("0812 3456 7890");
  await page.getByRole("button", { name: "Simpan dan selesai" }).click();
  await expect(
    page.getByRole("heading", { name: "Tokomu siap" }),
  ).toBeVisible();

  const { data } = await admin
    .from("stores")
    .select("*")
    .eq("owner_id", id)
    .single();
  expect(data).toMatchObject({
    name: "Dapur Bu Siti",
    slug,
    wa_number: "6281234567890",
  });
  expect(data!.onboarded_at).not.toBeNull();

  // Toko sudah lengkap: terlihat pemesan, dan kartu ajakan tidak muncul.
  await page.getByRole("link", { name: "Ke Dashboard" }).click();
  await expect(page.getByText("Lengkapi data toko")).toHaveCount(0);
  await visitorOpens(browser, slug, "Dapur Bu Siti");
});

test("onboarding dilewati: Dashboard jalan, toko tersembunyi, ada ajakan", async ({
  page,
  browser,
}) => {
  const id = await newOwner(page);
  await page.goto("/mulai");
  await page.getByRole("button", { name: "Lewati dulu, isi nanti" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByText("Lengkapi data toko")).toBeVisible();

  const { data } = await admin
    .from("stores")
    .select("*")
    .eq("owner_id", id)
    .single();
  expect(data!.onboarded_at).not.toBeNull();
  expect(data!.wa_number).toBeNull();
  await visitorOpens(browser, data!.slug, null);

  await page.getByRole("link", { name: "Isi sekarang" }).click();
  await expect(page).toHaveURL(/\/dashboard\/toko/);
  await expect(page.getByLabel("Nomor WhatsApp toko")).toHaveValue("");
});

test("onboarding butuh masuk dulu", async ({ page }) => {
  await page.goto("/mulai");
  await expect(page).toHaveURL(/\/masuk/);
});
