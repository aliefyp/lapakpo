import { describe, expect, it } from "vitest";
import type { OverviewPo } from "./overview";
import {
  debtors,
  monthlyTrend,
  poRowsOfMonth,
  recentClosedPos,
  shiftMonth,
  summarizeMonth,
  topMenus,
  type FinanceOrder,
} from "./keuangan";

const po = (over: Partial<OverviewPo> & { id: string }): OverviewPo => ({
  title: "PO",
  status: "closed",
  closes_at: "2026-11-01T00:00:00Z",
  delivery_date: "2026-12-06",
  shipping_mode: "flat",
  ...over,
});

const order = (
  over: Partial<FinanceOrder> & { id: string; pre_order_id: string },
): FinanceOrder => ({
  status: "selesai",
  payment_status: "lunas",
  paid_amount: 0,
  fulfillment: "pickup",
  shipping_fee: 0,
  subtotal: 100_000,
  discount: 0,
  customer_name: "Rina",
  customer_wa: "0811",
  delivery_date: "2026-12-06",
  ...over,
});

describe("shiftMonth", () => {
  it("moves across year boundaries", () => {
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-12", -5)).toBe("2026-07");
  });
});

describe("PO lintas bulan", () => {
  it("counts a PO in the month of its delivery date, with all its orders", () => {
    // PO kirim 2 Des, pesanannya dibuat sampai akhir November: tetap di Desember.
    const pos = [po({ id: "p1", delivery_date: "2026-12-02" })];
    const orders = [
      order({ id: "a", pre_order_id: "p1", subtotal: 50_000 }),
      order({ id: "b", pre_order_id: "p1", subtotal: 70_000 }),
    ];
    expect(summarizeMonth(pos, orders, "2026-12")).toMatchObject({
      pos: 1,
      orders: 2,
      omzet: 120_000,
    });
    expect(summarizeMonth(pos, orders, "2026-11")).toMatchObject({
      pos: 0,
      orders: 0,
      omzet: 0,
    });
  });

  it("ignores cancelled orders", () => {
    const pos = [po({ id: "p1" })];
    const orders = [
      order({ id: "a", pre_order_id: "p1" }),
      order({ id: "b", pre_order_id: "p1", status: "batal" }),
    ];
    expect(summarizeMonth(pos, orders, "2026-12").orders).toBe(1);
  });

  it("builds the trend in chronological order, ending at the given month", () => {
    const trend = monthlyTrend([], [], "2026-12", 6);
    expect(trend.map((t) => t.month)).toEqual([
      "2026-07",
      "2026-08",
      "2026-09",
      "2026-10",
      "2026-11",
      "2026-12",
    ]);
  });
});

describe("poRowsOfMonth", () => {
  it("lists the month's POs by delivery date with per-PO totals", () => {
    const pos = [
      po({ id: "p2", title: "Brownies", delivery_date: "2026-12-20" }),
      po({ id: "p1", title: "Risoles", delivery_date: "2026-12-08" }),
      po({ id: "p3", title: "November", delivery_date: "2026-11-28" }),
    ];
    const orders = [
      order({
        id: "a",
        pre_order_id: "p1",
        subtotal: 200_000,
        payment_status: "belum_bayar",
      }),
      order({ id: "b", pre_order_id: "p2", subtotal: 50_000 }),
    ];
    const rows = poRowsOfMonth(pos, orders, "2026-12");
    expect(rows.map((r) => r.title)).toEqual(["Risoles", "Brownies"]);
    expect(rows[0]).toMatchObject({
      orders: 1,
      omzet: 200_000,
      belumLunas: 200_000,
    });
  });
});

describe("debtors", () => {
  it("groups unpaid orders per customer, largest first, across all months", () => {
    const orders = [
      order({
        id: "a",
        pre_order_id: "nov",
        customer_wa: "0811",
        customer_name: "Rina",
        payment_status: "belum_bayar",
        subtotal: 80_000,
      }),
      order({
        id: "b",
        pre_order_id: "dec",
        customer_wa: "0811",
        customer_name: "Rina",
        payment_status: "dp",
        paid_amount: 20_000,
        subtotal: 100_000,
      }),
      order({
        id: "c",
        pre_order_id: "dec",
        customer_wa: "0822",
        customer_name: "Budi",
        payment_status: "belum_bayar",
        subtotal: 30_000,
      }),
      order({
        id: "d",
        pre_order_id: "dec",
        customer_wa: "0833",
        customer_name: "Sari",
        payment_status: "lunas",
      }),
      order({
        id: "e",
        pre_order_id: "dec",
        customer_wa: "0822",
        customer_name: "Budi",
        payment_status: "belum_bayar",
        status: "batal",
        subtotal: 999_000,
      }),
    ];
    const list = debtors(orders);
    expect(list.map((d) => [d.name, d.amount])).toEqual([
      ["Rina", 160_000],
      ["Budi", 30_000],
    ]);
    expect(list[0].orders.map((o) => o.id)).toEqual(["a", "b"]);
  });
});

describe("topMenus", () => {
  it("sums quantities per menu for the month, best sellers first", () => {
    const pos = [
      po({ id: "p1", delivery_date: "2026-12-08" }),
      po({ id: "p2", delivery_date: "2026-11-20" }),
    ];
    const orders = [
      order({
        id: "a",
        pre_order_id: "p1",
        order_items: [
          { product_name: "Risoles", qty: 4 },
          { product_name: "Bolu", qty: 1 },
        ],
      }),
      order({
        id: "b",
        pre_order_id: "p1",
        order_items: [{ product_name: "Risoles", qty: 6 }],
      }),
      order({
        id: "c",
        pre_order_id: "p2",
        order_items: [{ product_name: "Brownies", qty: 99 }],
      }),
      order({
        id: "d",
        pre_order_id: "p1",
        status: "batal",
        order_items: [{ product_name: "Bolu", qty: 50 }],
      }),
    ];
    expect(topMenus(pos, orders, "2026-12")).toEqual([
      { name: "Risoles", qty: 10 },
      { name: "Bolu", qty: 1 },
    ]);
  });
});

describe("recentClosedPos", () => {
  it("lists closed POs, most recent delivery first, skipping open and draft ones", () => {
    const pos = [
      po({ id: "open", status: "open", delivery_date: "2026-12-20" }),
      po({ id: "old", status: "closed", delivery_date: "2026-11-01" }),
      po({ id: "new", status: "closed", delivery_date: "2026-11-25" }),
      po({ id: "draft", status: "draft", delivery_date: "2026-11-27" }),
    ];
    const orders = [order({ id: "a", pre_order_id: "new", subtotal: 40_000 })];
    const rows = recentClosedPos(pos, orders, (p) => p.id === "open");
    expect(rows.map((r) => r.id)).toEqual(["new", "old"]);
    expect(rows[0]).toMatchObject({ orders: 1, omzet: 40_000 });
  });
});
