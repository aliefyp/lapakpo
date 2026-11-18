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
  ).toHaveAttribute("href", "/daftar?dari=hero");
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
  ).toHaveAttribute("href", "/daftar?dari=header");
});

test("anchor links scroll smoothly and stop clear of the header", async ({
  page,
}) => {
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "smooth");
  await page
    .getByRole("navigation", { name: "Pintasan" })
    .getByRole("link", { name: "Harga" })
    .click();
  await expect(page).toHaveURL(/#harga$/);
  await expect
    .poll(() =>
      page.evaluate(() =>
        Math.round(
          document.getElementById("harga")!.getBoundingClientRect().top,
        ),
      ),
    )
    .toBe(128);

  // Halaman lain tidak ikut bergulir halus setelah landing ditinggalkan.
  await page.getByRole("link", { name: "Masuk" }).first().click();
  await expect(page).toHaveURL(/\/masuk$/);
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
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
    "WhatsApp jadi penghubung",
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
  await expect(pricing).toContainText("Direncanakan");
  await expect(pricing).toContainText("diumumkan sebelum Pro dibuka");
  await expect(pricing).not.toContainText(/Rp\s?[1-9]/);

  // FAQ berbentuk percakapan: pertanyaan dan jawaban sama-sama terlihat tanpa klik.
  const faq = page.locator("#tanya-jawab");
  await faq.scrollIntoViewIfNeeded();
  await expect(faq.getByText("Pemesan harus bikin akun?")).toBeAttached();
  await expect(
    faq.getByText(/Nggak perlu\. Pemesan buka link toko/),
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
  await expect(features).toContainText("Nggak perlu nulis format teks khusus");
});

test("the payoff shows sample chats adding up to one recap", async ({
  page,
}) => {
  const payoff = page.locator('section[aria-labelledby="bukti-judul"]');
  await payoff.scrollIntoViewIfNeeded();
  await expect(
    payoff.getByRole("heading", { name: "Dari chat berantakan ke satu rekap" }),
  ).toBeVisible();
  await expect(payoff).toContainText("Semua nama dan pesanan di sini contoh.");
  await expect(payoff).toContainText("× 10");
  await expect(payoff).toContainText("Jl. Kenanga 7");
  await expect(payoff).toContainText("tinggal kamu catat di form");
});

test("keyboard focus stays visible on navy surfaces", async ({ page }) => {
  const cta = page.locator("#harga").getByRole("link", {
    name: "Daftar gratis",
  });
  await cta.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(cta).toBeFocused();
  await expect(cta).toHaveCSS("outline-color", "rgb(212, 239, 106)");
});

test("the demo walks from order to the owner's recap", async ({ page }) => {
  await page.goto("/contoh");
  await page
    .getByRole("button", { name: /Tambah/ })
    .first()
    .click();
  await page.getByRole("link", { name: "Lanjut" }).click();
  await expect(page).toHaveURL(/\/contoh\/pesan$/);
  await page.getByRole("button", { name: "Pesan" }).click();
  await expect(
    page.getByRole("heading", { name: "Pesanan tercatat" }),
  ).toBeVisible();
  await expect(page.getByText(/Halo Lapak Contoh/)).toBeVisible();
  // Satu dimsum dari pengunjung ditambah 10 dari pesanan contoh.
  await expect(page.getByText("× 11")).toBeVisible();
  await expect(page.locator('a[href*="wa.me"]')).toHaveCount(0);
});

test("the demo store can be tried without reaching anyone", async ({
  page,
}) => {
  await page.getByRole("link", { name: "Lihat contoh toko" }).click();
  await expect(page).toHaveURL(/\/contoh$/);
  await expect(page.getByText("Ini toko contoh.")).toBeVisible();
  await expect(page.locator('a[href*="wa.me"]')).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: /Daftar gratis dengan Google/ }),
  ).toHaveAttribute("href", "/daftar?dari=contoh");
});

test("privacy and terms are linked from the footer", async ({ page }) => {
  const footer = page.getByRole("navigation", { name: "Pintasan" });
  await footer.getByRole("link", { name: "Privasi" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Kebijakan Privasi" }),
  ).toBeVisible();
  await page.goto("/ketentuan");
  await expect(
    page.getByRole("heading", { level: 1, name: "Ketentuan Layanan" }),
  ).toBeVisible();
});

test("the first visit source is remembered for sign-up", async ({ page }) => {
  await page.goto("/?utm_source=instagram&fbclid=abc");
  await expect
    .poll(async () => {
      const cookies = await page.context().cookies();
      return decodeURIComponent(
        cookies.find((c) => c.name === "lp_asal")?.value ?? "",
      );
    })
    .toContain("instagram");
});

test("the photo credits page lists every source", async ({ page }) => {
  await page.goto("/kredit");
  await expect(
    page.getByRole("heading", { level: 1, name: "Kredit foto" }),
  ).toBeVisible();
  await expect(page.getByText(/Pijri Paijar/)).toBeVisible();
  await expect(page.getByText(/dibuat dengan AI/)).toBeVisible();
});

test("the hero fills at least one full viewport", async ({ page }) => {
  const { hero, viewport } = await page.evaluate(() => ({
    hero: document
      .querySelector("header h1")!
      .closest("header")!
      .getBoundingClientRect().height,
    viewport: window.innerHeight,
  }));
  // Bilah atas 64 px menempel di atas hero.
  expect(hero).toBeGreaterThanOrEqual(viewport - 64 - 1);
});

test("WhatsApp is described as a bridge, not the product", async ({ page }) => {
  await expect(
    page.getByText("WhatsApp jadi penghubung").first(),
  ).toBeAttached();
  await expect(page.getByText(/Pencatatannya ada di Lapak PO/)).toBeAttached();
  await expect(page.getByText("WhatsApp tetap buat ngobrol.")).toBeAttached();
});

test("search engines get title, description, canonical and structured data", async ({
  page,
  request,
}) => {
  await expect(page).toHaveTitle(/Lapak PO/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    /baju, jastip/,
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    /lapakpo\.com/,
  );
  await expect(page.locator("h1")).toHaveCount(1);
  const ld = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent())!,
  );
  const types = ld["@graph"].map((node: { "@type": string }) => node["@type"]);
  expect(types).toEqual(["SoftwareApplication", "FAQPage"]);
  expect(ld["@graph"][1].mainEntity).toHaveLength(6);

  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /dashboard");
  expect(robots).toContain("sitemap.xml");
  expect((await request.get("/sitemap.xml")).ok()).toBeTruthy();
  const og = await request.get("/opengraph-image");
  expect(og.ok()).toBeTruthy();
  expect(og.headers()["content-type"]).toContain("image/png");
});
