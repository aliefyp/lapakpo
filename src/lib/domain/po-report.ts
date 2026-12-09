/** Laporan satu PO untuk tab Laporan. Pesanan batal tidak dihitung di angka mana pun. */
import { unitPrice } from "./addons";
import { orderTotals, type PaymentStatus } from "./pricing";
import { poProfit, type CurrentCosts, type ProfitLine } from "./profit";

export type PoReportOrder = {
  status: string;
  payment_status: PaymentStatus;
  paid_amount: number;
  discount: number;
  shipping_fee: number | null;
  fulfillment: "pickup" | "delivery";
  delivery_date: string;
  customer_wa: string;
  lines: ProfitLine[];
};

export type PoReportMenu = {
  name: string;
  qty: number;
  quota: number | null;
  /** Harga menu + add-on; diskon pesanan tidak dibagi ke menu. */
  revenue: number;
  /** null bila ada modal yang belum diisi, supaya laba tidak tampak lebih besar. */
  profit: number | null;
  margin: number | null;
};

export function poReport(
  orders: readonly PoReportOrder[],
  menu: readonly { name: string; quota: number | null }[],
  costs: CurrentCosts,
) {
  const live = orders.filter((o) => o.status !== "batal");
  const menus = new Map<
    string,
    { qty: number; revenue: number; cost: number; unknown: boolean }
  >(menu.map((m) => [m.name, { qty: 0, revenue: 0, cost: 0, unknown: false }]));
  const addons = new Map<string, { qty: number; revenue: number }>();
  const days = new Map<string, { orders: number; omzet: number }>();
  const money = { omzet: 0, paid: 0, due: 0, shipping: 0 };
  const payments = { lunas: 0, dp: 0, belum_bayar: 0 };
  /** Nilai pesanan per status bayar. */
  const paymentValue = { lunas: 0, dp: 0, belum_bayar: 0 };
  const fulfillment = { delivery: 0, pickup: 0 };
  let missingShipping = 0;

  for (const o of live) {
    const t = orderTotals({
      lines: o.lines,
      shippingFee: o.shipping_fee,
      discount: o.discount,
      paymentStatus: o.payment_status,
      paidAmount: o.paid_amount,
    });
    money.omzet += t.total;
    money.paid += t.paid;
    money.due += t.due;
    money.shipping += o.shipping_fee ?? 0;
    payments[o.payment_status] += 1;
    paymentValue[o.payment_status] += t.total;
    fulfillment[o.fulfillment] += 1;
    if (o.fulfillment === "delivery" && o.shipping_fee === null)
      missingShipping += 1;
    const day = days.get(o.delivery_date) ?? { orders: 0, omzet: 0 };
    days.set(o.delivery_date, {
      orders: day.orders + 1,
      omzet: day.omzet + t.total,
    });

    for (const line of o.lines) {
      if (line.qty <= 0) continue;
      const row = menus.get(line.productName) ?? {
        qty: 0,
        revenue: 0,
        cost: 0,
        unknown: false,
      };
      menus.set(line.productName, row);
      row.qty += line.qty;
      row.revenue += line.qty * unitPrice(line);
      const hpp =
        line.hpp ??
        (line.productId ? costs.products.get(line.productId) : undefined);
      if (hpp === undefined) row.unknown = true;
      else row.cost += line.qty * hpp;
      for (const a of line.addons) {
        const addonHpp = a.hpp ?? costs.addons.get(a.id);
        if (addonHpp === undefined) row.unknown = true;
        else row.cost += line.qty * addonHpp;
        const sum = addons.get(a.name) ?? { qty: 0, revenue: 0 };
        addons.set(a.name, {
          qty: sum.qty + line.qty,
          revenue: sum.revenue + line.qty * a.price,
        });
      }
    }
  }

  const quota = new Map(menu.map((m) => [m.name, m.quota]));
  const byQty = <T extends { qty: number; name: string }>(a: T, b: T) =>
    b.qty - a.qty || a.name.localeCompare(b.name, "id");

  return {
    orders: live.length,
    cancelled: orders.length - live.length,
    customers: new Set(live.map((o) => o.customer_wa)).size,
    average: live.length ? Math.round(money.omzet / live.length) : 0,
    ...money,
    payments,
    paymentValue,
    fulfillment,
    missingShipping,
    days: [...days]
      .map(([date, d]) => ({ date, ...d }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    menus: [...menus]
      .map(([name, m]): PoReportMenu => {
        const profit = m.unknown || m.qty === 0 ? null : m.revenue - m.cost;
        return {
          name,
          qty: m.qty,
          quota: quota.get(name) ?? null,
          revenue: m.revenue,
          profit,
          margin:
            profit === null || m.revenue === 0 ? null : profit / m.revenue,
        };
      })
      .sort(byQty),
    addons: [...addons].map(([name, a]) => ({ name, ...a })).sort(byQty),
    profit: poProfit(live, costs),
  };
}
