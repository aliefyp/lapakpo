import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { archivoScope } from "@/app/fonts";
import { jakartaVariable } from "@/app/fonts-jakarta";
import { Menu } from "@/components/store/menu";
import { PoBanner } from "@/components/store/po-banner";
import { StoreSkeleton } from "@/components/store/skeleton";
import { StoreShell } from "@/components/store/store-shell";
import type { MenuItem, PreOrder, Store } from "@/lib/storefront";
import { SignupLink } from "@/components/landing/signup-link";

export const metadata: Metadata = {
  title: "Contoh toko · Lapak PO",
  description:
    "Coba halaman pesan yang dilihat pemesanmu. Semua isinya contoh.",
  robots: { index: false },
};

const DAY = 24 * 60 * 60 * 1000;
const STAMP = "2026-01-01T00:00:00.000Z";
const PO_ID = "contoh";

/** Nomor yang tidak bisa dihubungi: tautan WhatsApp di sini tidak boleh sampai ke orang sungguhan. */
const STORE: Store = {
  id: "contoh",
  owner_id: "contoh",
  slug: "contoh",
  name: "Lapak Contoh",
  description: null,
  wa_number: "620000000000",
  logo_path: null,
  logoUrl: null,
  onboarded_at: STAMP,
  payment_info: null,
  payment_qris_path: null,
  pickup_address: null,
  pickup_maps_url: null,
  theme_key: "larisin",
  timezone: "Asia/Jakarta",
  created_at: STAMP,
  updated_at: STAMP,
};

function photo(file: string) {
  return `/_next/image?url=${encodeURIComponent(`/landing/${file}`)}&w=256&q=75`;
}

function item(
  id: string,
  name: string,
  price: number,
  remaining: number,
  file: string,
  description: string | null,
  variant: MenuItem["variant"] = null,
): MenuItem {
  return {
    id,
    name,
    price,
    quota: 20,
    remaining,
    description,
    photoUrl: variant ? null : photo(file),
    addons: [],
    categoryId: null,
    category: null,
    variant,
  };
}

const SHIRT = {
  groupId: "kaos",
  groupName: "Kaos Zodiak",
  groupDescription: "Pilih ukuran yang pas.",
  groupPhotoUrl: photo("kaos.jpg"),
  label: "Ukuran",
};

const ITEMS: MenuItem[] = [
  item("dimsum", "Dimsum Ori (isi 6)", 25000, 8, "dimsum.jpg", "Dikirim beku."),
  item("kaos-s", "Kaos Zodiak S", 85000, 4, "kaos.jpg", null, {
    ...SHIRT,
    name: "S",
  }),
  item("kaos-m", "Kaos Zodiak M", 85000, 6, "kaos.jpg", null, {
    ...SHIRT,
    name: "M",
  }),
  item("kaos-l", "Kaos Zodiak L", 85000, 2, "kaos.jpg", null, {
    ...SHIRT,
    name: "L",
  }),
  item(
    "camilan",
    "Camilan Tokyo 200 g",
    60000,
    3,
    "toples-tokyo.jpg",
    "Titipan dari Tokyo.",
  ),
  item("gerabah", "Mangkuk Gerabah", 45000, 0, "keramik.jpg", "Dibuat tangan."),
];

/** Tanggalnya selalu relatif terhadap hari ini supaya PO contoh tetap terbuka. */
function demoPreOrder(): PreOrder {
  const now = Date.now();
  return {
    id: PO_ID,
    store_id: STORE.id,
    title: "PO Akhir Pekan",
    description: null,
    status: "open",
    closes_at: new Date(now + 2 * DAY).toISOString(),
    delivery_date: new Date(now + 4 * DAY).toISOString().slice(0, 10),
    allow_delivery: true,
    allow_pickup: true,
    pickup_address: null,
    pickup_maps_url: null,
    pickup_time_note: null,
    shipping_flat_fee: 0,
    shipping_mode: "flat",
    created_at: STAMP,
    updated_at: STAMP,
  };
}

/** Contoh halaman pemesan memakai komponen toko sungguhan, tanpa database dan tanpa pesanan. */
export default function DemoStorePage() {
  return (
    <div className={`${archivoScope} ${jakartaVariable}`}>
      <Suspense fallback={<StoreSkeleton />}>
        <DemoStore />
      </Suspense>
    </div>
  );
}

async function DemoStore() {
  await connection();
  const po = demoPreOrder();

  return (
    <StoreShell store={STORE} showChat={false}>
      <p className="bg-field mx-4 mb-3 rounded-2xl px-4 py-3 text-sm">
        <strong className="font-semibold">Ini toko contoh.</strong> Begini
        tampilan yang dilihat pemesanmu. Coba pilih produk, pesanan di sini
        tidak diproses.
      </p>
      <PoBanner store={STORE} po={po} showAskOwner={false} />
      <section aria-label="Produk" className="flex flex-1 flex-col pt-2">
        <Menu
          poId={PO_ID}
          items={ITEMS}
          open
          checkoutHref="/contoh#bikin-toko"
          store={{ name: STORE.name, wa_number: STORE.wa_number }}
          poTitle={po.title}
          deliveryDate={po.delivery_date}
        />
      </section>
      <section
        id="bikin-toko"
        aria-labelledby="bikin-toko-judul"
        className="t-panel mx-4 my-6 scroll-mt-4 p-5"
      >
        <h2 id="bikin-toko-judul" className="t-heading text-2xl">
          Mau toko seperti ini?
        </h2>
        <p className="text-ink-soft mt-2">
          Di toko sungguhan, pemesan lanjut isi nama dan nomor WhatsApp, lalu
          pesanannya tercatat dan kuotanya berkurang sendiri.
        </p>
        <SignupLink
          from="contoh"
          className="t-btn mt-4 inline-flex min-h-12 items-center gap-2 px-5 py-2"
        >
          Daftar gratis dengan Google
          <ArrowRight aria-hidden className="size-5" />
        </SignupLink>
        <Link
          href="/"
          className="text-ink-soft mt-2 flex min-h-11 items-center text-sm font-semibold underline underline-offset-2"
        >
          Kembali ke beranda
        </Link>
      </section>
    </StoreShell>
  );
}
