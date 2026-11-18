import type { MenuItem, PreOrder, Store } from "@/lib/storefront";

const DAY = 24 * 60 * 60 * 1000;
const STAMP = "2026-01-01T00:00:00.000Z";

export const DEMO_PO_ID = "contoh";

/** Nomor yang tidak bisa dihubungi: tautan WhatsApp di sini tidak boleh sampai ke orang sungguhan. */
export const DEMO_STORE: Store = {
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

export const DEMO_ITEMS: MenuItem[] = [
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
export function demoPreOrder(): PreOrder {
  const now = Date.now();
  return {
    id: DEMO_PO_ID,
    store_id: DEMO_STORE.id,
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
