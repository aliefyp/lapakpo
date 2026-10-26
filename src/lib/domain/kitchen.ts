import { formatRupiah, formatShortDate } from "./format";
import { orderTotals } from "./pricing";
import {
  PAYMENT_STATUS_LABEL,
  type OrderStatus,
  type PaymentStatusKey,
} from "./status";
import { displayWa } from "./whatsapp";

export type KitchenOrder = {
  code: string;
  customer_name: string;
  customer_wa: string;
  fulfillment: "pickup" | "delivery";
  address: string | null;
  address_note: string | null;
  time_note: string | null;
  notes: string | null;
  status: OrderStatus;
  payment_status: PaymentStatusKey;
  paid_amount: number;
  shipping_fee: number;
  discount: number;
  items: { product_name: string; price: number; qty: number }[];
};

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

/** Total qty per menu untuk dibuat, tanpa pesanan batal. Terbanyak dulu. */
export function productionRecap(orders: KitchenOrder[]) {
  const totals = new Map<string, number>();
  for (const order of orders.filter(active)) {
    for (const item of order.items)
      totals.set(
        item.product_name,
        (totals.get(item.product_name) ?? 0) + item.qty,
      );
  }
  return [...totals]
    .map(([name, qty]) => ({ name, qty }))
    .sort((a, b) => b.qty - a.qty || a.name.localeCompare(b.name, "id"));
}

/** PO yang direkap: setiap PO punya satu tanggal kirim. */
export type KitchenPo = { title: string; delivery_date: string };

export function recapText(po: KitchenPo, orders: KitchenOrder[]): string {
  const recap = productionRecap(orders);
  return [
    `*Rekap produksi ${po.title}*`,
    `Kirim ${formatShortDate(po.delivery_date)} · ${orders.filter(active).length} pesanan`,
    "",
    ...recap.map((r) => `• ${r.name}: ${r.qty}`),
  ].join("\n");
}

function itemsLine(order: KitchenOrder) {
  return order.items.map((i) => `${i.product_name} ×${i.qty}`).join(", ");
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
    `Kirim ${formatShortDate(po.delivery_date)}`,
  ];
  if (deliveries.length === 0) lines.push("Tidak ada pesanan antar.");
  deliveries.forEach((o, i) => {
    lines.push(
      "",
      `${i + 1}. ${o.customer_name} (${displayWa(o.customer_wa)}) #${o.code}`,
      `   ${o.address}${o.address_note ? ` (${o.address_note})` : ""}`,
      `   ${itemsLine(o)}`,
      `   ${dueLine(o)}${o.time_note ? ` · ${o.time_note}` : ""}`,
    );
  });
  if (pickups.length > 0) {
    lines.push("", `*Ambil sendiri*`);
    pickups.forEach((o, i) => {
      lines.push(
        `${i + 1}. ${o.customer_name} #${o.code}: ${itemsLine(o)} · ${dueLine(o)}`,
      );
    });
  }
  return lines.join("\n");
}

export function mapsSearchUrl(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

/**
 * Rekap produksi terhadap kuota PO: setiap menu PO muncul (yang belum dipesan bernilai 0), plus
 * menu yang sudah dipesan tetapi tidak lagi ada di PO. Terbanyak dulu.
 */
export function quotaRecap(
  orders: KitchenOrder[],
  menu: { name: string; quota: number | null }[],
) {
  const ordered = new Map(productionRecap(orders).map((r) => [r.name, r.qty]));
  const rows = menu.map((m) => ({
    name: m.name,
    qty: ordered.get(m.name) ?? 0,
    quota: m.quota,
  }));
  for (const [name, qty] of ordered)
    if (!menu.some((m) => m.name === name))
      rows.push({ name, qty, quota: null });
  return rows.sort(
    (a, b) => b.qty - a.qty || a.name.localeCompare(b.name, "id"),
  );
}

/** Hal yang menunggu owner di satu PO: konfirmasi, tagihan dan ongkir yang belum diisi. */
export function attention(orders: KitchenOrder[]) {
  const live = orders.filter(active);
  const unpaid = live.map((o) => totalOf(o).due).filter((due) => due > 0);
  return {
    waiting: live.filter((o) => o.status === "baru").length,
    unpaidCount: unpaid.length,
    unpaidTotal: unpaid.reduce((sum, due) => sum + due, 0),
    missingShipping: live.filter(
      (o) => o.fulfillment === "delivery" && o.shipping_fee === 0,
    ).length,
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
      return order.fulfillment === "delivery" && order.shipping_fee === 0;
  }
}

/** Cari pesanan lewat nama pemesan, kode (#ABCDE) atau nama menu. */
export function matchesSearch(order: KitchenOrder, query: string) {
  const q = query.trim().toLocaleLowerCase("id").replace(/^#/, "");
  if (!q) return true;
  return [
    order.customer_name,
    order.code,
    ...order.items.map((i) => i.product_name),
  ].some((text) => text.toLocaleLowerCase("id").includes(q));
}
