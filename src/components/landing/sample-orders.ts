/**
 * Satu set pesanan contoh untuk landing dan toko contoh. Chat dan pesanannya sengaja cocok, jadi
 * rekap yang ditampilkan benar-benar hasil penjumlahan isi chat itu. Semua nama fiktif.
 */
export type SampleOrder = {
  name: string;
  items: readonly (readonly [product: string, qty: number])[];
  address?: string;
};

export const SAMPLE_CHATS = [
  { from: "Bu Dewi", text: "Kak, dimsum 2 ya. Ambil sendiri hari Sabtu" },
  { from: "Nia", text: "Masih ada nggak kak?" },
  { from: "Rina", text: "Kaos zodiak M 1, dimsum 1. Antar ke Jl. Melati 4 ya" },
  { from: "Maya", text: "Aku kaos M ya kak" },
  { from: "Pak Budi", text: "Dimsum 3, kirim ke Jl. Anggrek 12" },
  { from: "Maya", text: "Eh ganti L aja, nanti kuambil" },
  { from: "Sari", text: "Camilan Tokyo 2 ya, kuambil" },
  { from: "Tia", text: "Dimsum 4 sama camilan 1. Antar ke Jl. Kenanga 7" },
] as const;

const DIMSUM = "Dimsum Ori (isi 6)";
const SNACK = "Camilan Tokyo 200 g";

export const SAMPLE_ORDERS: readonly SampleOrder[] = [
  { name: "Bu Dewi", items: [[DIMSUM, 2]] },
  {
    name: "Rina",
    items: [
      ["Kaos Zodiak M", 1],
      [DIMSUM, 1],
    ],
    address: "Jl. Melati 4",
  },
  { name: "Maya", items: [["Kaos Zodiak L", 1]] },
  { name: "Pak Budi", items: [[DIMSUM, 3]], address: "Jl. Anggrek 12" },
  { name: "Sari", items: [[SNACK, 2]] },
  {
    name: "Tia",
    items: [
      [DIMSUM, 4],
      [SNACK, 1],
    ],
    address: "Jl. Kenanga 7",
  },
];

/** Jumlah yang harus dibuat per produk, terbanyak lebih dulu. */
export function productionRecap(orders: readonly SampleOrder[]) {
  const totals = new Map<string, number>();
  for (const order of orders)
    for (const [product, qty] of order.items)
      totals.set(product, (totals.get(product) ?? 0) + qty);
  return [...totals]
    .map(([name, qty]) => ({ name, qty }))
    .sort((a, b) => b.qty - a.qty);
}

export function deliveryList(orders: readonly SampleOrder[]) {
  return orders.flatMap((order) =>
    order.address ? [{ name: order.name, address: order.address }] : [],
  );
}

export const SAMPLE_RECAP = productionRecap(SAMPLE_ORDERS);
export const SAMPLE_DELIVERIES = deliveryList(SAMPLE_ORDERS);
