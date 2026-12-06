import { orderMoney, type OverviewOrder, type OverviewPo } from "./overview";

/**
 * Laporan keuangan. Setiap PO masuk ke SATU bulan, yaitu bulan tanggal kirim PO-nya, dan semua
 * pesanannya ikut di PO itu. Jadi PO lintas bulan tidak pernah terbelah.
 */

/** Pesanan dengan data pelanggan, untuk daftar tagihan. */
export type FinanceOrder = OverviewOrder & {
  customer_name: string;
  customer_wa: string;
  pre_order_id: string;
  order_items?: { product_name: string; qty: number }[];
};

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(month: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00Z`));
}

const live = (o: OverviewOrder) => o.status !== "batal";

/** Pesanan yang masuk ke sebuah bulan: semua pesanan hidup milik PO yang kirimnya di bulan itu. */
function ordersOfMonth(
  pos: OverviewPo[],
  orders: OverviewOrder[],
  month: string,
) {
  const ids = new Set(
    pos.filter((po) => po.delivery_date.startsWith(month)).map((po) => po.id),
  );
  return orders.filter((o) => live(o) && ids.has(o.pre_order_id));
}

export type MonthSummary = {
  month: string;
  pos: number;
  orders: number;
  omzet: number;
  ongkir: number;
};

export function summarizeMonth(
  pos: OverviewPo[],
  orders: OverviewOrder[],
  month: string,
): MonthSummary {
  const mine = ordersOfMonth(pos, orders, month);
  return {
    month,
    pos: pos.filter((po) => po.delivery_date.startsWith(month)).length,
    orders: mine.length,
    omzet: mine.reduce((sum, o) => sum + orderMoney(o).total, 0),
    ongkir: mine.reduce((sum, o) => sum + (o.shipping_fee ?? 0), 0),
  };
}

/** Tren omzet, bulan terlama di atas, berakhir di `endMonth`. */
export function monthlyTrend(
  pos: OverviewPo[],
  orders: OverviewOrder[],
  endMonth: string,
  count = 6,
): MonthSummary[] {
  return Array.from({ length: count }, (_, i) =>
    summarizeMonth(pos, orders, shiftMonth(endMonth, i - (count - 1))),
  );
}

export type PoRow = {
  id: string;
  title: string;
  delivery_date: string;
  orders: number;
  omzet: number;
  belumLunas: number;
};

/** PO yang kirimnya di bulan itu, tanggal kirim terdekat di atas. */
export function poRowsOfMonth(
  pos: OverviewPo[],
  orders: OverviewOrder[],
  month: string,
): PoRow[] {
  return pos
    .filter((po) => po.delivery_date.startsWith(month))
    .sort((a, b) => a.delivery_date.localeCompare(b.delivery_date))
    .map((po) => {
      const mine = orders.filter((o) => o.pre_order_id === po.id && live(o));
      return {
        id: po.id,
        title: po.title,
        delivery_date: po.delivery_date,
        orders: mine.length,
        omzet: mine.reduce((sum, o) => sum + orderMoney(o).total, 0),
        belumLunas: mine.reduce((sum, o) => sum + orderMoney(o).due, 0),
      };
    });
}

export type Debtor = {
  key: string;
  name: string;
  wa: string;
  amount: number;
  orders: { id: string; poId: string; due: number }[];
};

/**
 * Daftar tagihan: pelanggan dengan pesanan belum lunas dari semua PO (tagihan tidak mengikuti
 * bulan), diurutkan dari nilai terbesar. Pelanggan dikenali dari nomor WA-nya.
 */
export function debtors(orders: FinanceOrder[]): Debtor[] {
  const map = new Map<string, Debtor>();
  for (const o of orders) {
    if (!live(o)) continue;
    const due = orderMoney(o).due;
    if (due <= 0) continue;
    const key = o.customer_wa;
    const row = map.get(key) ?? {
      key,
      name: o.customer_name,
      wa: o.customer_wa,
      amount: 0,
      orders: [],
    };
    row.amount += due;
    row.orders.push({ id: o.id, poId: o.pre_order_id, due });
    map.set(key, row);
  }
  return [...map.values()].sort((a, b) => b.amount - a.amount);
}

/** Nama singkat bulan, mis. "Des". */
export function monthShort(month: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00Z`));
}

export type MenuSales = { name: string; qty: number };

/** Menu terlaris di bulan kirim itu, dihitung dari pesanan hidup. */
export function topMenus(
  pos: OverviewPo[],
  orders: FinanceOrder[],
  month: string,
  limit = 5,
): MenuSales[] {
  const ids = new Set(
    pos.filter((po) => po.delivery_date.startsWith(month)).map((po) => po.id),
  );
  const qty = new Map<string, number>();
  for (const o of orders) {
    if (!live(o) || !ids.has(o.pre_order_id)) continue;
    for (const item of o.order_items ?? []) {
      qty.set(item.product_name, (qty.get(item.product_name) ?? 0) + item.qty);
    }
  }
  return [...qty]
    .map(([name, n]) => ({ name, qty: n }))
    .sort((a, b) => b.qty - a.qty)
    .slice(0, limit);
}

export type ClosedPoRow = {
  id: string;
  title: string;
  delivery_date: string;
  orders: number;
  omzet: number;
};

/** PO yang sudah tidak dibuka lagi, kirim terbaru di atas. */
export function recentClosedPos(
  pos: OverviewPo[],
  orders: FinanceOrder[],
  isOpen: (po: OverviewPo) => boolean,
  limit = 4,
): ClosedPoRow[] {
  return pos
    .filter((po) => po.status !== "draft" && !isOpen(po))
    .sort((a, b) => b.delivery_date.localeCompare(a.delivery_date))
    .slice(0, limit)
    .map((po) => {
      const mine = orders.filter((o) => o.pre_order_id === po.id && live(o));
      return {
        id: po.id,
        title: po.title,
        delivery_date: po.delivery_date,
        orders: mine.length,
        omzet: mine.reduce((sum, o) => sum + orderMoney(o).total, 0),
      };
    });
}
