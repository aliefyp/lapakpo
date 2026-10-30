import { shippingPending, type ShippingMode } from "./shipping";
import { isPoOpen } from "./schedule";

/** PO yang ikut ringkasan Dashboard. */
export type OverviewPo = {
  id: string;
  title: string;
  status: "draft" | "open" | "closed";
  closes_at: string;
  delivery_date: string;
  shipping_mode: ShippingMode;
};

/** Pesanan ringan (tanpa isi) dari beberapa PO sekaligus. */
export type OverviewOrder = {
  id: string;
  pre_order_id: string;
  status:
    | "baru"
    | "dikonfirmasi"
    | "diproses"
    | "siap"
    | "dikirim"
    | "selesai"
    | "batal";
  payment_status: "belum_bayar" | "dp" | "lunas";
  paid_amount: number;
  fulfillment: "pickup" | "delivery";
  shipping_fee: number;
  subtotal: number;
  discount: number;
  delivery_date: string;
};

/** Tagihan satu pesanan, dengan aturan yang sama seperti orderTotals. */
export function orderMoney(o: OverviewOrder) {
  const total = o.subtotal + o.shipping_fee - o.discount;
  const paid =
    o.payment_status === "lunas"
      ? total
      : o.payment_status === "dp"
        ? Math.min(o.paid_amount, total)
        : 0;
  return { total, paid, due: Math.max(total - paid, 0) };
}

const live = (o: OverviewOrder) => o.status !== "batal";

export type AttentionKind = "baru" | "tutup" | "ongkir" | "belum-bayar";

export type AttentionRow = {
  kind: AttentionKind;
  poId: string;
  poTitle: string;
  count: number;
  /** Rupiah yang belum dibayar (belum-bayar) atau jam sebelum tutup (tutup). */
  amount: number;
  href: string;
};

const HOUR = 3_600_000;

/**
 * Hal yang menunggu owner di semua PO: pesanan baru, PO yang segera tutup, ongkir kosong dan
 * tagihan. Urutannya mengikuti seberapa cepat owner perlu bertindak, lalu PO terbaru dulu.
 */
export function attentionRows(
  pos: OverviewPo[],
  orders: OverviewOrder[],
  now: Date = new Date(),
): AttentionRow[] {
  const rows: AttentionRow[] = [];
  for (const po of pos) {
    const mine = orders.filter((o) => o.pre_order_id === po.id && live(o));
    const base = `/dashboard/po/${po.id}`;
    const waiting = mine.filter((o) => o.status === "baru").length;
    if (waiting > 0)
      rows.push({
        kind: "baru",
        poId: po.id,
        poTitle: po.title,
        count: waiting,
        amount: 0,
        href: `${base}?filter=baru`,
      });
    if (isPoOpen(po, now)) {
      const left = new Date(po.closes_at).getTime() - now.getTime();
      if (left <= 24 * HOUR)
        rows.push({
          kind: "tutup",
          poId: po.id,
          poTitle: po.title,
          count: mine.length,
          amount: Math.max(Math.ceil(left / HOUR), 1),
          href: base,
        });
    }
    const noFee = mine.filter((o) => shippingPending(o, po.shipping_mode));
    if (noFee.length > 0)
      rows.push({
        kind: "ongkir",
        poId: po.id,
        poTitle: po.title,
        count: noFee.length,
        amount: 0,
        href: `${base}?filter=ongkir`,
      });
    const unpaid = mine.filter((o) => orderMoney(o).due > 0);
    if (unpaid.length > 0)
      rows.push({
        kind: "belum-bayar",
        poId: po.id,
        poTitle: po.title,
        count: unpaid.length,
        amount: unpaid.reduce((sum, o) => sum + orderMoney(o).due, 0),
        href: `${base}?filter=belum-bayar`,
      });
  }
  const priority: Record<AttentionKind, number> = {
    baru: 0,
    tutup: 1,
    ongkir: 2,
    "belum-bayar": 3,
  };
  // sort stabil: urutan PO (terbaru dulu) tetap terjaga di dalam jenis yang sama.
  return rows.sort((a, b) => priority[a.kind] - priority[b.kind]);
}

/** Tanggal berikutnya (YYYY-MM-DD) tanpa bergantung pada zona waktu mesin. */
export function nextDay(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

export type AgendaRow = {
  poId: string;
  poTitle: string;
  date: string;
  delivery: number;
  pickup: number;
  /** Belum siap: masih Baru, Dikonfirmasi atau Diproses. */
  notReady: number;
};

/** Pesanan yang harus keluar hari ini dan besok, per PO. Pesanan selesai dan batal tidak dihitung. */
export function agenda(
  pos: OverviewPo[],
  orders: OverviewOrder[],
  today: string,
): AgendaRow[] {
  const days = [today, nextDay(today)];
  const rows: AgendaRow[] = [];
  for (const date of days) {
    for (const po of pos) {
      const mine = orders.filter(
        (o) =>
          o.pre_order_id === po.id &&
          o.delivery_date === date &&
          live(o) &&
          o.status !== "selesai",
      );
      if (mine.length === 0) continue;
      rows.push({
        poId: po.id,
        poTitle: po.title,
        date,
        delivery: mine.filter((o) => o.fulfillment === "delivery").length,
        pickup: mine.filter((o) => o.fulfillment === "pickup").length,
        notReady: mine.filter((o) =>
          ["baru", "dikonfirmasi", "diproses"].includes(o.status),
        ).length,
      });
    }
  }
  return rows;
}

/** Uang pesanan yang dikirim pada bulan itu (YYYY-MM): yang sudah diterima dan yang belum. */
export function monthMoney(orders: OverviewOrder[], month: string) {
  const mine = orders.filter(
    (o) => live(o) && o.delivery_date.startsWith(month),
  );
  return mine.reduce(
    (sum, o) => {
      const m = orderMoney(o);
      return {
        orders: sum.orders + 1,
        collected: sum.collected + m.paid,
        outstanding: sum.outstanding + m.due,
      };
    },
    { orders: 0, collected: 0, outstanding: 0 },
  );
}

export type TrendRow = {
  id: string;
  title: string;
  delivery_date: string;
  orders: number;
  value: number;
};

/** Nilai pesanan beberapa PO terakhir, yang paling lama di atas. */
export function poTrend(
  pos: OverviewPo[],
  orders: OverviewOrder[],
  limit = 6,
): TrendRow[] {
  return [...pos]
    .sort((a, b) => b.delivery_date.localeCompare(a.delivery_date))
    .slice(0, limit)
    .reverse()
    .map((po) => {
      const mine = orders.filter((o) => o.pre_order_id === po.id && live(o));
      return {
        id: po.id,
        title: po.title,
        delivery_date: po.delivery_date,
        orders: mine.length,
        value: mine.reduce((sum, o) => sum + orderMoney(o).total, 0),
      };
    });
}
