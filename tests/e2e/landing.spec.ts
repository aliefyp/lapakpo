import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("landing says what it is and sends visitors to sign up", async ({
  page,
}) => {
  await expect(
    page.getByRole("heading", { level: 1, name: /Pre-order rapi/ }),
  ).toBeVisible();
  // Tidak terbatas pada makanan: jenis jualan lain disebut di layar pertama.
  await expect(page.getByText(/baju, jastip/).first()).toBeVisible();
  await expect(
    page.getByRole("link", { name: /^Daftar gratis dengan Google/ }).first(),
  ).toHaveAttribute("href", "/masuk");
  await expect(
    page.getByRole("link", { name: "Masuk" }).first(),
  ).toHaveAttribute("href", "/masuk");
});

test("the page fits the phone width and credits its photos", async ({
  page,
}) => {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  // Kredit foto tidak ditumpuk di footer, tapi tetap ada di halaman sendiri.
  await expect(page.getByRole("link", { name: "Kredit foto" })).toHaveAttribute(
    "href",
    "/kredit",
  );
  await expect(page.getByRole("link", { name: "bitbaki.com" })).toHaveAttribute(
    "href",
    "https://bitbaki.com",
  );
});

test("the header has plain nav links that jump to their sections", async ({
  page,
}) => {
  for (const id of [
    "cara-kerja",
    "cocok-untuk",
    "fitur",
    "harga",
    "tanya-jawab",
  ]) {
    await expect(page.locator(`#${id}`)).toHaveCount(1);
  }
  await expect(
    page.getByRole("navigation", { name: "Utama" }).getByRole("link", {
      name: "Daftar gratis",
    }),
  ).toHaveAttribute("href", "/masuk");
});

test("the how-it-works story shows every step without any click", async ({
  page,
}) => {
  const story = page.locator("#cara-kerja");
  await story.scrollIntoViewIfNeeded();
  for (const title of [
    "Buat PO",
    "Bagikan satu link",
    "Pemesan memilih produk",
    "Pesanan sampai ke WhatsApp Anda",
    "Pesanan tercatat, kuota berkurang",
    "Konfirmasi dan tandai lunas",
    "Rekap siap",
  ]) {
    await expect(story.getByRole("heading", { name: title })).toBeAttached();
  }
});

test("use cases cover more than food", async ({ page }) => {
  const section = page.locator("#cocok-untuk");
  await section.scrollIntoViewIfNeeded();
  for (const title of [
    "Makanan dan kue",
    "Baju dan fashion",
    "Jastip",
    "Kerajinan dan lainnya",
  ]) {
    await expect(section.getByRole("heading", { name: title })).toBeAttached();
  }
});

test("pricing and FAQ are fully readable without interaction", async ({
  page,
}) => {
  const pricing = page.locator("#harga");
  await pricing.scrollIntoViewIfNeeded();
  await expect(pricing).toContainText("Rp0 selama masa awal");
  await expect(pricing).toContainText("Segera, direncanakan");
  await expect(pricing).toContainText("diumumkan sebelum Pro dibuka");
  await expect(pricing).not.toContainText(/Rp\s?[1-9]/);

  // FAQ berbentuk percakapan: pertanyaan dan jawaban sama-sama terlihat tanpa klik.
  const faq = page.locator("#tanya-jawab");
  await faq.scrollIntoViewIfNeeded();
  await expect(
    faq.getByText("Apakah pemesan harus membuat akun?"),
  ).toBeAttached();
  await expect(
    faq.getByText(/Tidak\. Pemesan membuka link toko/),
  ).toBeAttached();
  await expect(faq.getByText(/Belum\. Konfirmasi, ongkir/)).toBeAttached();
});

test("the selling points are concrete and the chat order form is not text-based", async ({
  page,
}) => {
  const features = page.locator("#fitur");
  await features.scrollIntoViewIfNeeded();
  await expect(
    features.getByRole("heading", {
      name: "Tak ada lagi jual lebih dari yang sanggup dibuat",
    }),
  ).toBeAttached();
  await expect(
    features.getByRole("heading", {
      name: "Pesanan dari chat, tinggal pilih produk",
    }),
  ).toBeAttached();
  await expect(features).toContainText(
    "Tidak perlu menulis format teks khusus",
  );
});

test("the photo credits page lists every source", async ({ page }) => {
  await page.goto("/kredit");
  await expect(
    page.getByRole("heading", { level: 1, name: "Kredit foto" }),
  ).toBeVisible();
  await expect(page.getByText(/Pijri Paijar/)).toBeVisible();
  await expect(page.getByText(/Roniyronron/).first()).toBeVisible();
});
