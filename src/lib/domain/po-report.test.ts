import { describe, expect, it } from "vitest";
import { poReport, type PoReportOrder } from "./po-report";

const order: PoReportOrder = {
  status: "baru",
  payment_status: "dp",
  paid_amount: 20000,
  discount: 5000,
  shipping_fee: 10000,
  fulfillment: "delivery",
  delivery_date: "2026-12-10",
  customer_wa: "62811",
  lines: [
    {
      productId: "p1",
      productName: "Bolu",
      qty: 2,
      price: 50000,
      hpp: 30000,
      addons: [{ id: "a1", name: "Keju", price: 5000, hpp: 2000 }],
    },
  ],
};
const costs = { products: new Map(), addons: new Map() };
const menu = [
  { name: "Bolu", quota: 10 },
  { name: "Nastar", quota: null },
];

describe("poReport", () => {
  it("sums money, payments and menus without cancelled orders", () => {
    const r = poReport(
      [order, { ...order, status: "batal", customer_wa: "62822" }],
      menu,
      costs,
    );
    expect(r).toMatchObject({
      orders: 1,
      cancelled: 1,
      customers: 1,
      omzet: 115000,
      paid: 20000,
      due: 95000,
      shipping: 10000,
      payments: { lunas: 0, dp: 1, belum_bayar: 0 },
      fulfillment: { delivery: 1, pickup: 0 },
    });
    expect(r.menus).toEqual([
      {
        name: "Bolu",
        qty: 2,
        quota: 10,
        revenue: 110000,
        profit: 46000,
        margin: 46000 / 110000,
      },
      {
        name: "Nastar",
        qty: 0,
        quota: null,
        revenue: 0,
        profit: null,
        margin: null,
      },
    ]);
    expect(r.addons).toEqual([{ name: "Keju", qty: 2, revenue: 10000 }]);
    // Nilai pesanan tanpa ongkir, setelah diskon.
    expect(r.profit).toMatchObject({ revenue: 105000, cost: 64000 });
  });

  it("hides a menu's profit when its cost is unknown", () => {
    const r = poReport(
      [{ ...order, lines: [{ ...order.lines[0], hpp: null, addons: [] }] }],
      menu,
      costs,
    );
    expect(r.menus[0].profit).toBeNull();
    expect(r.profit.noCost).toBe(true);
  });
});
