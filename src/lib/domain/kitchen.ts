import { lineName, type AddonSnap } from "./addons";
import { pointMapsUrl, rowPoint } from "./location";
import {
  formatDate,
  formatDateChoices,
  formatRupiah,
  formatShortDate,
} from "./format";
import { shippingPending, type ShippingMode } from "./shipping";
import { orderTotals } from "./pricing";
import {
  PAYMENT_STATUS_LABEL,
  type OrderStatus,
  type PaymentStatusKey,
} from "./status";
import { displayWa } from "./whatsapp";

export type KitchenOrder = {
  code: string;
  /** Token halaman pesanan pemesan; tanpa token pesan Chat tidak memuat link. */
  access_token?: string;
  customer_name: string;
  customer_wa: string;
  fulfillment: "pickup" | "delivery";
  address: string | null;
  address_note: string | null;
  address_lat?: number | null;
  address_lng?: number | null;
  /** Tanggal antar/ambil pesanan (yyyy-mm-dd); PO beberapa tanggal: pilihan pemesan. */
  delivery_date?: string;
  time_note: string | null;
  notes: string | null;
  status: OrderStatus;
  payment_status: PaymentStatusKey;
  paid_amount: number;
  shipping_fee: number | null;
  discount: number;
  /** Cara ongkir PO pesanan ini; tanpa nilai dianggap dinamis. */
  shipping_mode?: ShippingMode;
  items: {
    product_name: string;
    price: number;
    qty: number;
    addons?: AddonSnap[];
  }[];
};

export type RecapRow = {
  name: string;
  qty: number;
  /** Porsi yang memakai tiap add-on, untuk disiapkan dapur. Terbanyak dulu. */
  addons: { name: string; qty: number }[];
};

const byQty = (
  a: { name: string; qty: number },
  b: { name: string; qty: number },
) => b.qty - a.qty || a.name.localeCompare(b.name, "id");

const active = (o: KitchenOrder) => o.status !== "batal";

/** Urutan kerja; pesanan ambil sendiri melewati "Dikirim". */
export function nextStatus(
  status: OrderStatus,
  fulfillment: KitchenOrder["fulfillment"],
): OrderStatus | null {
  switch (status) {
    case "baru":
      return "dikonfirmasi";
    case "dikonfirmasi":
      return "diproses";
    case "diproses":
      return "siap";
    case "siap":
      return fulfillment === "delivery" ? "dikirim" : "selesai";
    case "dikirim":
      return "selesai";
    default:
      return null;
  }
}

/** Kebalikan nextStatus, untuk membatalkan tap yang keliru. */
export function previousStatus(
  status: OrderStatus,
  fulfillment: KitchenOrder["fulfillment"],
): OrderStatus | null {
  switch (status) {
    case "dikonfirmasi":
      return "baru";
    case "diproses":
      return "dikonfirmasi";
    case "siap":
      return "diproses";
    case "dikirim":
      return "siap";
    case "selesai":
      return fulfillment === "delivery" ? "dikirim" : "siap";
    default:
      return null;
  }
}

export function totalOf(order: KitchenOrder) {
  return orderTotals({
    lines: order.items,
    shippingFee: order.shipping_fee,
    discount: order.discount,
    paymentStatus: order.payment_status,
    paidAmount: order.paid_amount,
  });
}

export function daySummary(orders: KitchenOrder[]) {
  const live = orders.filter(active);
  return {
    count: live.length,
    delivery: live.filter((o) => o.fulfillment === "delivery").length,
    pickup: live.filter((o) => o.fulfillment === "pickup").length,
    total: live.reduce((sum, o) => sum + totalOf(o).total, 0),
  };
}

/**
 * Total qty per menu untuk dibuat, tanpa pesanan batal, dengan rincian add-on per menu.
 * Terbanyak dulu.
 */
export function productionRecap(orders: KitchenOrder[]): RecapRow[] {
  const totals = new Map<
    string,
    { qty: number; addons: Map<string, number> }
  >();
  for (const order of orders.filter(active)) {
    for (const item of order.items) {
      const row = totals.get(item.product_name) ?? {
        qty: 0,
        addons: new Map<string, number>(),
      };
      row.qty += item.qty;
      for (const addon of item.addons ?? [])
        row.addons.set(
          addon.name,
          (row.addons.get(addon.name) ?? 0) + item.qty,
        );
      totals.set(item.product_name, row);
    }
  }
  return [...totals]
    .map(([name, row]) => ({
      name,
      qty: row.qty,
      addons: [...row.addons]
        .map(([addon, qty]) => ({ name: addon, qty }))
        .sort(byQty),
    }))
    .sort(byQty);
}

/**
 * PO yang direkap. `delivery_dates`: tanggal yang dicakup teks (satu tanggal yang disaring, atau
 * semua pilihan PO); tanpa nilai berarti hanya `delivery_date`.
 */
export type KitchenPo = {
  title: string;
  delivery_date: string;
  delivery_dates?: string[];
};

const poDates = (po: KitchenPo) => po.delivery_dates ?? [po.delivery_date];

export function recapText(po: KitchenPo, orders: KitchenOrder[]): string {
  const recap = productionRecap(orders);
  return [
    `*Rekap produksi ${po.title}*`,
    `Kirim ${formatDateChoices(poDates(po))} · ${orders.filter(active).length} pesanan`,
    "",
    ...recap.flatMap((r) => [
      `• ${r.name}: ${r.qty}`,
      ...r.addons.map((a) => `   + ${a.name}: ${a.qty}`),
    ]),
  ].join("\n");
}

function itemsLine(order: KitchenOrder) {
  return order.items
    .map((i) => `${lineName(i.product_name, i.addons)} ×${i.qty}`)
    .join(", ");
}

function dueLine(order: KitchenOrder) {
  const { due } = totalOf(order);
  return order.payment_status === "lunas" || due === 0
    ? "Lunas"
    : `${PAYMENT_STATUS_LABEL[order.payment_status]}, tagih ${formatRupiah(due)}`;
}

/** Daftar antar (untuk kurir) dan daftar ambil, siap ditempel ke WhatsApp. */
export function deliveryText(po: KitchenPo, orders: KitchenOrder[]): string {
  const live = orders.filter(active);
  const deliveries = live.filter((o) => o.fulfillment === "delivery");
  const pickups = live.filter((o) => o.fulfillment === "pickup");
  const lines = [
    `*Daftar antar ${po.title}*`,
    `Kirim ${formatDateChoices(poDates(po))}`,
  ];
  // Mencakup beberapa tanggal: setiap pesanan menyebut tanggalnya, diurutkan per tanggal.
  const several = poDates(po).length > 1;
  const when = (o: KitchenOrder) =>
    several && o.delivery_date ? ` · ${formatShortDate(o.delivery_date)}` : "";
  if (several) {
    const byDate = (a: KitchenOrder, b: KitchenOrder) =>
      (a.delivery_date ?? "").localeCompare(b.delivery_date ?? "");
    deliveries.sort(byDate);
    pickups.sort(byDate);
  }
  if (deliveries.length === 0) lines.push("Tidak ada pesanan antar.");
  deliveries.forEach((o, i) => {
    lines.push(
      "",
      `${i + 1}. ${o.customer_name} (${displayWa(o.customer_wa)}) #${o.code}${when(o)}`,
      `   ${o.address}${o.address_note ? ` (${o.address_note})` : ""}`,
      ...pointLine(o),
      `   ${itemsLine(o)}`,
      `   ${dueLine(o)}${o.time_note ? ` · ${o.time_note}` : ""}`,
    );
  });
  if (pickups.length > 0) {
    lines.push("", `*Ambil sendiri*`);
    pickups.forEach((o, i) => {
      lines.push(
        `${i + 1}. ${o.customer_name} #${o.code}${when(o)}: ${itemsLine(o)} · ${dueLine(o)}`,
      );
    });
  }
  return lines.join("\n");
}

/** Baris link titik lokasi di daftar antar, bila pemesan menandai titik. */
function pointLine(o: KitchenOrder): string[] {
  const point = rowPoint(o, "address");
  return point ? [`   Peta: ${pointMapsUrl(point)}`] : [];
}

/**
 * Rekap produksi terhadap kuota PO: setiap menu PO muncul (yang belum dipesan bernilai 0), plus
 * menu yang sudah dipesan tetapi tidak lagi ada di PO. Terbanyak dulu.
 */
export function quotaRecap(
  orders: KitchenOrder[],
  menu: { name: string; quota: number | null }[],
) {
  const ordered = new Map(productionRecap(orders).map((r) => [r.name, r]));
  const rows = menu.map((m) => ({
    name: m.name,
    qty: ordered.get(m.name)?.qty ?? 0,
    addons: ordered.get(m.name)?.addons ?? [],
    quota: m.quota,
  }));
  for (const [name, row] of ordered)
    if (!menu.some((m) => m.name === name))
      rows.push({ name, qty: row.qty, addons: row.addons, quota: null });
  return rows.sort(byQty);
}

/** Hal yang menunggu owner di satu PO: konfirmasi, tagihan dan ongkir yang belum diisi. */
export function attention(orders: KitchenOrder[]) {
  const live = orders.filter(active);
  const unpaid = live.map((o) => totalOf(o).due).filter((due) => due > 0);
  return {
    waiting: live.filter((o) => o.status === "baru").length,
    unpaidCount: unpaid.length,
    unpaidTotal: unpaid.reduce((sum, due) => sum + due, 0),
    missingShipping: live.filter((o) => shippingPending(o)).length,
  };
}

export type OrderFilter = "baru" | "belum-bayar" | "ongkir";

export const ORDER_FILTERS: OrderFilter[] = ["baru", "belum-bayar", "ongkir"];

/** Saring pesanan aktif menurut hal yang menunggu owner. Tanpa filter: semua pesanan. */
export function matchesFilter(order: KitchenOrder, filter: OrderFilter | null) {
  if (!filter) return true;
  if (!active(order)) return false;
  switch (filter) {
    case "baru":
      return order.status === "baru";
    case "belum-bayar":
      return totalOf(order).due > 0;
    case "ongkir":
      return shippingPending(order);
  }
}

/** Cari pesanan lewat nama pemesan, kode (#ABCDE) atau nama menu. */
export function matchesSearch(order: KitchenOrder, query: string) {
  const q = query.trim().toLocaleLowerCase("id").replace(/^#/, "");
  if (!q) return true;
  return [
    order.customer_name,
    order.code,
    ...order.items.flatMap((i) => [
      i.product_name,
      ...(i.addons ?? []).map((a) => a.name),
    ]),
  ].some((text) => text.toLocaleLowerCase("id").includes(q));
}

export type ChatContext = {
  storeName?: string | null;
  /** Alamat halaman toko (`https://host/slug`), dasar link halaman pesanan pemesan. */
  storeUrl?: string | null;
  /** Tanggal kirim PO pesanan ini (yyyy-mm-dd). */
  deliveryDate?: string | null;
  /** Info pembayaran toko (rekening, QRIS), dikirim selama masih ada tagihan. */
  paymentInfo?: string | null;
};

/**
 * Pesan awal di tombol Chat owner → pemesan, disesuaikan dengan status pesanan dan tagihannya.
 * Owner tinggal membaca dan mengirim; isinya bisa diubah di WhatsApp sebelum dikirim.
 */
export function customerChatText(
  order: KitchenOrder,
  ctx: ChatContext = {},
): string {
  const code = `*#${order.code}*`;
  const store = ctx.storeName ? ` di ${ctx.storeName}` : "";
  const hello = `Halo Kak ${order.customer_name}`;
  const { total, due } = totalOf(order);
  const delivery = order.fulfillment === "delivery";
  // Tanggal pesanan itu sendiri; PO beberapa tanggal bisa berbeda dari tanggal pertama PO.
  const date = order.delivery_date ?? ctx.deliveryDate;

  const itemLines = order.items.flatMap((i) => [
    `• ${lineName(i.product_name, i.addons)} × ${i.qty}`,
  ]);
  const head: Record<OrderStatus, string[]> = {
    baru: [
      `${hello}, pesanan ${code} sudah kami terima. Ini rinciannya:`,
      ...itemLines,
    ],
    dikonfirmasi: [
      `${hello}, pesanan ${code} sudah kami konfirmasi${date ? ` untuk ${formatDate(date)}` : ""}.`,
    ],
    diproses: [`${hello}, pesanan ${code} sedang kami siapkan.`],
    siap: [
      delivery
        ? `${hello}, pesanan ${code} sudah siap dan segera kami antar.`
        : `${hello}, pesanan ${code} sudah siap diambil.`,
    ],
    dikirim: [
      `${hello}, pesanan ${code} sedang dalam perjalanan ke alamat Kakak.`,
    ],
    selesai: [
      `${hello}, pesanan ${code} sudah selesai. Kalau ada kendala, kabari kami ya.`,
    ],
    batal: [
      `${hello}, pesanan ${code} kami batalkan. Mohon maaf atas ketidaknyamanannya, kalau ada pertanyaan kabari kami ya.`,
    ],
  };

  const lines = [...head[order.status]];
  // Tagihan ikut selama masih ada yang belum dibayar, termasuk pesanan yang sudah selesai.
  // Hanya pesanan batal yang tidak menagih.
  if (order.status !== "batal") {
    // Kabar ongkir hanya relevan selama pesanan masih berjalan.
    const pendingShipping =
      order.status !== "selesai" && shippingPending(order);
    if (due > 0 || pendingShipping) lines.push("");
    if (due > 0)
      lines.push(
        order.payment_status === "dp"
          ? `Sisa pembayaran: ${formatRupiah(due)}`
          : `Total pembayaran: ${formatRupiah(total)}`,
      );
    if (pendingShipping)
      lines.push("Ongkir belum termasuk, nanti kami kabari.");
    if (due > 0 && ctx.paymentInfo)
      lines.push("", "Pembayaran ke:", ctx.paymentInfo);
  }
  if (order.status === "baru")
    lines.push("", "Mohon dicek ya Kak, kalau sudah benar kami proses.");
  if (ctx.storeUrl && order.access_token)
    lines.push(
      "",
      "Lihat detail dan status pesanan:",
      `${ctx.storeUrl}/pesanan/${order.code}?t=${order.access_token}`,
    );
  // Setiap pesan ditutup dengan ucapan terima kasih.
  lines.push(
    "",
    order.status === "batal"
      ? "Terima kasih atas pengertiannya."
      : `Terima kasih sudah memesan${store}.`,
  );
  return lines.join("\n");
}
