import { orderMoney, type OverviewPo } from "./overview";
import { poProfit, type CurrentCosts, type ProfitLine } from "./profit";
import { shiftMonth } from "./keuangan";

/**
 * Laporan untuk keputusan: ringkasan dengan pembanding, menu, dan pelanggan. Setiap PO masuk ke
 * bulan tanggal kirimnya; tanggal kirim pesanan selalu sama dengan PO-nya.
 */

/** Pesanan dengan baris menu, siap dihitung omzet dan labanya. */
export type ReportOrder = {
  id: string;
  pre_order_id: string;
  status: string;
  payment_status: "belum_bayar" | "dp" | "lunas";
  paid_amount: number;
  subtotal: number;
  shipping_fee: number | null;
  discount: number;
  customer_name: string;
  customer_wa: string;
  lines: (ProfitLine & { poItemId: string })[];
};

/** Baris PO beserta kuotanya, untuk persentase kuota terjual. */
export type ReportPoItem = {
  id: string;
  pre_order_id: string;
  quota: number | null;
};

export const RANGES = [1, 3, 6, 12] as const;
export type Range = (typeof RANGES)[number];

export const MARGIN_THIN = 0.3;
const SELL_HOT = 0.9;
const SELL_SLOW = 0.5;

const live = (o: { status: string }) => o.status !== "batal";

/** Bulan-bulan dalam rentang yang berakhir di `end`, terlama dulu. */
export function rangeMonths(end: string, span: number): string[] {
  return Array.from({ length: span }, (_, i) =>
    shiftMonth(end, i - (span - 1)),
  );
}

/**
 * Periode beberapa bulan selalu disejajarkan ke bulan berjalan (mis. Okt–Des, Jul–Sep), supaya
 * bulan berjalan selalu ada di batang terakhir grafik. Bulan yang dipilih masuk ke periode yang
 * memuatnya: November dengan rentang 3 bulan menjadi Okt–Des.
 */
export function alignEnd(end: string, span: number, current: string): string {
  const back = Math.floor(Math.max(monthsBetween(end, current), 0) / span);
  return shiftMonth(current, -back * span);
}

/**
 * Periode laporan dari query `?bulan=YYYY-MM&rentang=N`: bulan masa depan tidak ada datanya, jadi
 * periode disejajarkan ke bulan berjalan. Dipakai halaman Laporan dan ekspor Excel.
 */
export function reportPeriod(
  search: { bulan?: string | string[]; rentang?: string | string[] },
  current: string,
): { end: string; span: Range } {
  const asked =
    typeof search.bulan === "string" && /^\d{4}-\d{2}$/.test(search.bulan)
      ? search.bulan
      : current;
  const span = (RANGES as readonly number[]).includes(Number(search.rentang))
    ? (Number(search.rentang) as Range)
    : 1;
  return {
    end: alignEnd(asked > current ? current : asked, span, current),
    span,
  };
}

/** Jumlah batang grafik per rentang: satu batang mewakili satu periode sepanjang rentang. */
export const CHART_BARS: Record<Range, number> = { 1: 6, 3: 4, 6: 4, 12: 3 };

function monthsBetween(from: string, to: string): number {
  const [fy, fm] = from.split("-").map(Number);
  const [ty, tm] = to.split("-").map(Number);
  return ty * 12 + tm - (fy * 12 + fm);
}

/**
 * Akhir periode paling kanan di grafik `count` periode sepanjang `span` bulan. Periode disejajarkan
 * dengan periode yang dilihat (`end`), lalu didorong sejauh mungkin ke bulan berjalan: grafik tetap
 * di tempat saat berpindah periode, dan baru bergeser bila periode yang dilihat keluar dari grafik.
 */
export function chartLast(
  end: string,
  span: number,
  current: string,
  count: number,
): string {
  const steps = Math.floor(Math.max(monthsBetween(end, current), 0) / span);
  return shiftMonth(end, Math.min(steps, count - 1) * span);
}

function posIn(pos: OverviewPo[], months: readonly string[]) {
  const set = new Set(months);
  return pos.filter((po) => set.has(po.delivery_date.slice(0, 7)));
}

function ordersIn(
  pos: OverviewPo[],
  orders: ReportOrder[],
  months: readonly string[],
) {
  const ids = new Set(posIn(pos, months).map((po) => po.id));
  return orders.filter((o) => live(o) && ids.has(o.pre_order_id));
}

function profitOf(orders: ReportOrder[], costs: CurrentCosts) {
  return poProfit(
    orders.map((o) => ({
      status: o.status,
      discount: o.discount,
      lines: o.lines,
    })),
    costs,
  );
}

export type Summary = {
  pos: number;
  orders: number;
  /** Nilai pesanan termasuk ongkir, sama dengan total di invoice. */
  omzet: number;
  /** Rata-rata nilai satu pesanan. */
  average: number;
  customers: number;
  profit: number;
  margin: number | null;
  /** Semua baris punya HPP. */
  complete: boolean;
  /** Belum ada HPP sama sekali; laba tidak bisa ditampilkan. */
  noCost: boolean;
  missing: string[];
};

export function summarize(
  pos: OverviewPo[],
  orders: ReportOrder[],
  costs: CurrentCosts,
  months: readonly string[],
): Summary {
  const mine = ordersIn(pos, orders, months);
  const omzet = mine.reduce((sum, o) => sum + orderMoney(o).total, 0);
  const p = profitOf(mine, costs);
  return {
    pos: posIn(pos, months).length,
    orders: mine.length,
    omzet,
    average: mine.length ? Math.round(omzet / mine.length) : 0,
    customers: new Set(mine.map((o) => o.customer_wa)).size,
    profit: p.profit,
    margin: p.margin,
    complete: p.complete,
    noCost: p.noCost,
    missing: [
      ...p.missingProducts.map((m) => m.name),
      ...p.missingAddons.map((m) => m.name),
    ],
  };
}

/** Perubahan relatif; null bila pembandingnya 0 (tidak bermakna). */
export function change(now: number, before: number): number | null {
  return before > 0 ? (now - before) / before : null;
}

export type TrendPeriod = {
  /** Bulan terakhir periode; menjadi kunci dan tautan batang. */
  end: string;
  omzet: number;
  profit: number | null;
  orders: number;
  pos: number;
};

/** `count` periode sepanjang `span` bulan yang berakhir di `last`, terlama dulu. */
export function trend(
  pos: OverviewPo[],
  orders: ReportOrder[],
  costs: CurrentCosts,
  last: string,
  span: number,
  count: number,
): TrendPeriod[] {
  return Array.from({ length: count }, (_, i) => {
    const end = shiftMonth(last, (i - (count - 1)) * span);
    const s = summarize(pos, orders, costs, rangeMonths(end, span));
    return {
      end,
      omzet: s.omzet,
      profit: s.noCost ? null : s.profit,
      orders: s.orders,
      pos: s.pos,
    };
  });
}

export type PoRow = {
  id: string;
  title: string;
  delivery_date: string;
  orders: number;
  omzet: number;
  unpaid: number;
  /** Null bila belum ada HPP sama sekali untuk PO ini. */
  profit: number | null;
};

/** PO yang dikirim dalam rentang, tanggal kirim terdekat di atas. */
export function poRows(
  pos: OverviewPo[],
  orders: ReportOrder[],
  costs: CurrentCosts,
  months: readonly string[],
): PoRow[] {
  return posIn(pos, months)
    .sort((a, b) => a.delivery_date.localeCompare(b.delivery_date))
    .map((po) => {
      const mine = orders.filter((o) => o.pre_order_id === po.id && live(o));
      const p = profitOf(mine, costs);
      return {
        id: po.id,
        title: po.title,
        delivery_date: po.delivery_date,
        orders: mine.length,
        omzet: mine.reduce((sum, o) => sum + orderMoney(o).total, 0),
        unpaid: mine.reduce((sum, o) => sum + orderMoney(o).due, 0),
        profit: p.noCost ? null : p.profit,
      };
    });
}

export type MenuFlag = "laris" | "margin-tipis" | "kurang-laku";

export type MenuRow = {
  name: string;
  qty: number;
  previousQty: number;
  /** Harga menu + add-on × jumlah. */
  revenue: number;
  profit: number | null;
  margin: number | null;
  /** Porsi terjual ÷ kuota, hanya dari PO yang memberi kuota menu ini. */
  sellThrough: number | null;
  flags: MenuFlag[];
};

function menuTotals(
  pos: OverviewPo[],
  orders: ReportOrder[],
  costs: CurrentCosts,
  months: readonly string[],
) {
  const rows = new Map<
    string,
    { qty: number; lines: ReportOrder["lines"]; poItems: Set<string> }
  >();
  for (const o of ordersIn(pos, orders, months)) {
    for (const line of o.lines) {
      if (line.qty <= 0) continue;
      const row = rows.get(line.productName) ?? {
        qty: 0,
        lines: [],
        poItems: new Set<string>(),
      };
      row.qty += line.qty;
      row.lines.push(line);
      row.poItems.add(line.poItemId);
      rows.set(line.productName, row);
    }
  }
  return new Map(
    [...rows].map(([name, row]) => {
      const p = poProfit(
        [{ status: "menu", discount: 0, lines: row.lines }],
        costs,
      );
      return [
        name,
        {
          ...row,
          revenue: p.revenue,
          profit: p.noCost ? null : p.profit,
          margin: p.noCost ? null : p.margin,
        },
      ];
    }),
  );
}

/** Menu dalam rentang, terlaris dulu, dengan pembanding rentang sebelumnya dan penanda. */
export function menuReport(
  pos: OverviewPo[],
  orders: ReportOrder[],
  poItems: ReportPoItem[],
  costs: CurrentCosts,
  months: readonly string[],
  previous: readonly string[],
): MenuRow[] {
  const now = menuTotals(pos, orders, costs, months);
  const before = menuTotals(pos, orders, costs, previous);
  const quotaOf = new Map(poItems.map((i) => [i.id, i.quota]));
  // Porsi terjual per baris PO, untuk dibandingkan dengan kuotanya.
  const soldOf = new Map<string, number>();
  for (const o of ordersIn(pos, orders, months))
    for (const line of o.lines)
      soldOf.set(line.poItemId, (soldOf.get(line.poItemId) ?? 0) + line.qty);

  return [...now]
    .map(([name, row]) => {
      let quota = 0;
      let sold = 0;
      for (const id of row.poItems) {
        const q = quotaOf.get(id);
        if (q) {
          quota += q;
          sold += soldOf.get(id) ?? 0;
        }
      }
      const sellThrough = quota > 0 ? Math.min(sold / quota, 1) : null;
      const flags: MenuFlag[] = [];
      if (sellThrough !== null && sellThrough >= SELL_HOT) flags.push("laris");
      if (row.margin !== null && row.margin < MARGIN_THIN)
        flags.push("margin-tipis");
      if (sellThrough !== null && sellThrough < SELL_SLOW)
        flags.push("kurang-laku");
      return {
        name,
        qty: row.qty,
        previousQty: before.get(name)?.qty ?? 0,
        revenue: row.revenue,
        profit: row.profit,
        margin: row.margin,
        sellThrough,
        flags,
      };
    })
    .sort((a, b) => b.qty - a.qty || b.revenue - a.revenue);
}

export type AddonRow = {
  name: string;
  /** Porsi yang memakai add-on ini. */
  qty: number;
  /** Menu tempat add-on ini paling sering dipilih. */
  menu: string;
  /** Porsi menu itu yang memakai add-on ini. */
  share: number;
};

export function addonReport(
  pos: OverviewPo[],
  orders: ReportOrder[],
  months: readonly string[],
): AddonRow[] {
  const menuQty = new Map<string, number>();
  const pairs = new Map<string, Map<string, number>>();
  for (const o of ordersIn(pos, orders, months)) {
    for (const line of o.lines) {
      if (line.qty <= 0) continue;
      menuQty.set(
        line.productName,
        (menuQty.get(line.productName) ?? 0) + line.qty,
      );
      for (const addon of line.addons) {
        const byMenu = pairs.get(addon.name) ?? new Map<string, number>();
        byMenu.set(
          line.productName,
          (byMenu.get(line.productName) ?? 0) + line.qty,
        );
        pairs.set(addon.name, byMenu);
      }
    }
  }
  return [...pairs]
    .map(([name, byMenu]) => {
      const [menu, top] = [...byMenu].sort((a, b) => b[1] - a[1])[0];
      return {
        name,
        qty: [...byMenu.values()].reduce((s, n) => s + n, 0),
        menu,
        share: top / (menuQty.get(menu) || 1),
      };
    })
    .sort((a, b) => b.qty - a.qty);
}

export type LoyalCustomer = {
  wa: string;
  name: string;
  orders: number;
  total: number;
  lastDate: string;
};

/** Pelanggan dengan belanja terbesar dalam rentang. */
export function loyalCustomers(
  pos: OverviewPo[],
  orders: ReportOrder[],
  months: readonly string[],
  limit = 10,
): LoyalCustomer[] {
  const dateOf = new Map(pos.map((po) => [po.id, po.delivery_date]));
  const map = new Map<string, LoyalCustomer>();
  for (const o of ordersIn(pos, orders, months)) {
    const date = dateOf.get(o.pre_order_id) ?? "";
    const row = map.get(o.customer_wa) ?? {
      wa: o.customer_wa,
      name: o.customer_name,
      orders: 0,
      total: 0,
      lastDate: "",
    };
    row.orders += 1;
    row.total += orderMoney(o).total;
    if (date >= row.lastDate) {
      row.lastDate = date;
      row.name = o.customer_name;
    }
    map.set(o.customer_wa, row);
  }
  return [...map.values()]
    .sort((a, b) => b.total - a.total || b.orders - a.orders)
    .slice(0, limit);
}

/** Riwayat ringkas untuk mencari pelanggan yang menghilang. */
export type HistoryOrder = {
  pre_order_id: string;
  status: string;
  customer_name: string;
  customer_wa: string;
};

export type LapsedCustomer = {
  wa: string;
  name: string;
  orders: number;
  lastDate: string;
};

/**
 * Pelanggan rutin (minimal 2 pesanan) yang tidak memesan di `missed` PO terakhir yang sudah
 * selesai. PO yang masih dibuka tidak dihitung: mereka mungkin masih akan memesan.
 */
export function lapsedCustomers(
  pos: OverviewPo[],
  history: HistoryOrder[],
  isOpen: (po: OverviewPo) => boolean,
  missed = 2,
  limit = 10,
): LapsedCustomer[] {
  const done = pos
    .filter((po) => po.status !== "draft" && !isOpen(po))
    .sort((a, b) => b.delivery_date.localeCompare(a.delivery_date));
  if (done.length < missed) return [];
  const recent = new Set(done.slice(0, missed).map((po) => po.id));
  const dateOf = new Map(pos.map((po) => [po.id, po.delivery_date]));

  const map = new Map<string, LapsedCustomer & { recent: boolean }>();
  for (const o of history) {
    if (!live(o)) continue;
    const date = dateOf.get(o.pre_order_id) ?? "";
    const row = map.get(o.customer_wa) ?? {
      wa: o.customer_wa,
      name: o.customer_name,
      orders: 0,
      lastDate: "",
      recent: false,
    };
    row.orders += 1;
    if (recent.has(o.pre_order_id)) row.recent = true;
    if (date >= row.lastDate) {
      row.lastDate = date;
      row.name = o.customer_name;
    }
    map.set(o.customer_wa, row);
  }
  return [...map.values()]
    .filter((c) => c.orders >= 2 && !c.recent)
    .sort((a, b) => b.orders - a.orders || b.lastDate.localeCompare(a.lastDate))
    .slice(0, limit)
    .map(({ wa, name, orders, lastDate }) => ({ wa, name, orders, lastDate }));
}
