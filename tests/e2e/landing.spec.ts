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
  const cta = page
    .getByRole("link", { name: /^Daftar gratis dengan Google/ })
    .first();
  await expect(cta).toHaveAttribute("href", "/masuk");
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
  await expect(page.getByText(/Foto: Dimsum oleh Pijri Paijar/)).toBeVisible();
  await expect(page.getByRole("link", { name: "bitbaki.com" })).toHaveAttribute(
    "href",
    "https://bitbaki.com",
  );
});

test("the slider walks through the four stages", async ({ page }) => {
  const slider = page.getByRole("slider", { name: "Tahap cara kerja" });
  await slider.scrollIntoViewIfNeeded();
  await expect(
    page.getByRole("heading", { name: "Atur menu, kuota, tanggal kirim." }),
  ).toBeVisible();
  await slider.focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
  await expect(
    page.getByRole("heading", { name: "Salin rekap produksi ke WhatsApp." }),
  ).toBeVisible();
  await expect(
    page.getByText("Rekap produksi", { exact: true }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Bagikan link" }).click();
  await expect(
    page.getByRole("heading", { name: "Bagikan satu link ke bio dan chat." }),
  ).toBeVisible();
});

test("feature switches open their consequence", async ({ page }) => {
  const toggle = page.getByRole("switch", {
    name: "PO tutup sendiri di batas tutup.",
  });
  await toggle.scrollIntoViewIfNeeded();
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await expect(
    page.getByText("Tidak ada pesanan masuk setelah waktu yang Anda tentukan"),
  ).toBeVisible();
});

test("pricing is a preview without invented prices", async ({ page }) => {
  const pricing = page.getByRole("region", {
    name: "Mulai gratis, Pro menyusul",
  });
  await pricing.scrollIntoViewIfNeeded();
  await expect(pricing).toContainText("selama masa awal");
  await pricing.getByRole("tab", { name: "Pro" }).click();
  await expect(pricing).toContainText("Segera");
  await expect(pricing).toContainText("diumumkan sebelum Pro dibuka");
  await expect(pricing).not.toContainText(/Rp\s?[1-9]/);
});

test("the FAQ opens one answer at a time", async ({ page }) => {
  const first = page.getByText("Apakah pemesan harus membuat akun?");
  const second = page.getByText("Apakah pembayaran terjadi di aplikasi?");
  await first.scrollIntoViewIfNeeded();
  await first.click();
  await expect(
    page.getByText(/Tidak\. Pemesan membuka link toko/),
  ).toBeVisible();
  await second.click();
  await expect(page.getByText(/Belum\. Konfirmasi, ongkir/)).toBeVisible();
  await expect(
    page.getByText(/Tidak\. Pemesan membuka link toko/),
  ).toBeHidden();
});
