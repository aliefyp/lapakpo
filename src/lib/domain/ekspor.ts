import { unitPrice, type AddonSnap } from "./addons";
import { pointMapsUrl, rowPoint } from "./location";
import { orderTotals } from "./pricing";
import {
  ORDER_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
  type OrderStatus,
  type PaymentStatusKey,
} from "./status";
import { displayWa } from "./whatsapp";

/**
 * Isi ekspor Excel untuk pembukuan: semua pesanan dalam rentang tanggal kirim, lintas PO.
 * Fungsi murni; berkasnya ditulis `lib/ekspor/workbook.ts`.
 */

export type ExportOrder = {
  code: string;
  created_at: string;
  delivery_date: string;
  pre_order_id: string;
  customer_name: string;
  customer_wa: string;
  fulfillment: "pickup" | "delivery";
  address: string | null;
  address_note: string | null;
  address_lat: number | null;
  address_lng: number | null;
  notes: string | null;
  status: OrderStatus;
  payment_status: PaymentStatusKey;
  payment_method: keyof typeof PAYMENT_METHOD_LABEL | null;
  paid_amount: number;
  shipping_fee: number | null;
  discount: number;
  items: {
    product_name: string;
    price: number;
    qty: number;
    hpp: number | null;
    addons: AddonSnap[];
  }[];
};

export type ExportPo = { id: string; title: string };

export type Cell = string | number | null;

export type Sheet = {
  name: string;
  columns: { header: string; width: number; money?: boolean }[];
  rows: Cell[][];
};

/** "2026-12-08 11:20" dalam zona waktu toko: bisa diurutkan dan dibaca Excel. */
export function localDateTime(iso: string, timezone: string): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: timezone,
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(iso));
}

const live = (o: { status: string }) => o.status !== "batal";

function sorted(orders: ExportOrder[]): ExportOrder[] {
  return [...orders].sort(
    (a, b) =>
      a.delivery_date.localeCompare(b.delivery_date) ||
      a.created_at.localeCompare(b.created_at),
  );
}

function totals(o: ExportOrder) {
  return orderTotals({
    lines: o.items,
    shippingFee: o.shipping_fee,
    discount: o.discount,
    paymentStatus: o.payment_status,
    paidAmount: o.paid_amount,
  });
}

export function exportSheets(
  orders: ExportOrder[],
  pos: ExportPo[],
  timezone: string,
): Sheet[] {
  const title = new Map(pos.map((p) => [p.id, p.title]));
  const poOf = (o: ExportOrder) => title.get(o.pre_order_id) ?? "";
  const list = sorted(orders);

  const pesanan: Sheet = {
    name: "Pesanan",
    columns: [
      { header: "Kode", width: 9 },
      { header: "Tanggal pesan", width: 17 },
      { header: "Tanggal kirim", width: 13 },
      { header: "PO", width: 24 },
      { header: "Pemesan", width: 20 },
      { header: "WhatsApp", width: 16 },
      { header: "Cara terima", width: 13 },
      { header: "Alamat", width: 32 },
      { header: "Patokan", width: 20 },
      { header: "Titik lokasi", width: 22 },
      { header: "Status", width: 13 },
      { header: "Status bayar", width: 12 },
      { header: "Metode bayar", width: 13 },
      { header: "Subtotal", width: 12, money: true },
      { header: "Ongkir", width: 10, money: true },
      { header: "Diskon", width: 10, money: true },
      { header: "Total", width: 12, money: true },
      { header: "Dibayar", width: 12, money: true },
      { header: "Sisa tagihan", width: 12, money: true },
      { header: "Catatan", width: 28 },
    ],
    rows: list.map((o) => {
      const t = totals(o);
      const point = rowPoint(o, "address");
      const delivery = o.fulfillment === "delivery";
      const counted = live(o);
      return [
        o.code,
        localDateTime(o.created_at, timezone),
        o.delivery_date,
        poOf(o),
        o.customer_name,
        displayWa(o.customer_wa),
        delivery ? "Diantar" : "Ambil sendiri",
        delivery ? o.address : null,
        delivery ? o.address_note : null,
        delivery && point ? pointMapsUrl(point) : null,
        ORDER_STATUS_LABEL[o.status],
        PAYMENT_STATUS_LABEL[o.payment_status],
        o.payment_method ? PAYMENT_METHOD_LABEL[o.payment_method] : null,
        t.subtotal,
        o.shipping_fee,
        o.discount,
        t.total,
        // Pesanan batal tidak ditagih; nominalnya tetap terlihat di Total.
        counted ? t.paid : 0,
        counted ? t.due : 0,
        o.notes,
      ];
    }),
  };

  const item: Sheet = {
    name: "Item",
    columns: [
      { header: "Kode", width: 9 },
      { header: "Tanggal kirim", width: 13 },
      { header: "PO", width: 24 },
      { header: "Pemesan", width: 20 },
      { header: "Status", width: 13 },
      { header: "Menu", width: 28 },
      { header: "Add-on", width: 20 },
      { header: "Harga satuan", width: 13, money: true },
      { header: "Jumlah", width: 8 },
      { header: "Subtotal", width: 12, money: true },
      { header: "HPP satuan", width: 12, money: true },
      { header: "HPP total", width: 12, money: true },
    ],
    rows: list.flatMap((o) =>
      o.items.map((line) => {
        const unit = unitPrice(line);
        return [
          o.code,
          o.delivery_date,
          poOf(o),
          o.customer_name,
          ORDER_STATUS_LABEL[o.status],
          line.product_name,
          line.addons.map((a) => a.name).join(", ") || null,
          unit,
          line.qty,
          unit * line.qty,
          line.hpp,
          line.hpp === null ? null : line.hpp * line.qty,
        ];
      }),
    ),
  };

  // Per PO: pesanan batal hanya dihitung jumlahnya, tidak masuk omzet.
  const groups = new Map<string, ExportOrder[]>();
  for (const o of list) {
    const key = `${o.pre_order_id}|${o.delivery_date}`;
    groups.set(key, [...(groups.get(key) ?? []), o]);
  }
  const perPoRows: Cell[][] = [];
  const sum = { orders: 0, cancelled: 0, omzet: 0, paid: 0, due: 0 };
  for (const group of groups.values()) {
    const counted = group.filter(live);
    const money = counted.map(totals);
    const row = {
      orders: counted.length,
      cancelled: group.length - counted.length,
      omzet: money.reduce((s, t) => s + t.total, 0),
      paid: money.reduce((s, t) => s + t.paid, 0),
      due: money.reduce((s, t) => s + t.due, 0),
    };
    for (const k of Object.keys(sum) as (keyof typeof sum)[]) sum[k] += row[k];
    perPoRows.push([
      poOf(group[0]),
      group[0].delivery_date,
      row.orders,
      row.cancelled,
      row.omzet,
      row.paid,
      row.due,
    ]);
  }
  if (perPoRows.length)
    perPoRows.push([
      "Total",
      null,
      sum.orders,
      sum.cancelled,
      sum.omzet,
      sum.paid,
      sum.due,
    ]);

  const perPo: Sheet = {
    name: "Per PO",
    columns: [
      { header: "PO", width: 28 },
      { header: "Tanggal kirim", width: 13 },
      { header: "Pesanan", width: 9 },
      { header: "Batal", width: 7 },
      { header: "Omzet", width: 14, money: true },
      { header: "Dibayar", width: 14, money: true },
      { header: "Sisa tagihan", width: 14, money: true },
    ],
    rows: perPoRows,
  };

  return [perPo, pesanan, item];
}
