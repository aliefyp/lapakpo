import { describe, expect, it } from "vitest";
import {
  agenda,
  attentionRows,
  monthMoney,
  nextDay,
  orderMoney,
  poTrend,
  type OverviewOrder,
  type OverviewPo,
} from "./overview";

const NOW = new Date("2026-10-29T03:00:00Z");

const po = (over: Partial<OverviewPo>): OverviewPo => ({
  id: "po1",
  title: "PO Week 2",
  status: "open",
  closes_at: "2026-10-29T13:00:00Z", // 10 jam lagi
  delivery_date: "2026-10-30",
  shipping_mode: "dinamis",
  ...over,
});

const order = (over: Partial<OverviewOrder>): OverviewOrder => ({
  id: "o1",
  pre_order_id: "po1",
  status: "baru",
  payment_status: "belum_bayar",
  paid_amount: 0,
  fulfillment: "pickup",
  shipping_fee: 0,
  subtotal: 100000,
  discount: 0,
  delivery_date: "2026-10-30",
  ...over,
});

describe("orderMoney", () => {
  it("counts down payments and clamps to the total", () => {
    expect(
      orderMoney(order({ payment_status: "dp", paid_amount: 40000 })),
    ).toEqual({
      total: 100000,
      paid: 40000,
      due: 60000,
    });
    expect(
      orderMoney(order({ payment_status: "dp", paid_amount: 999999 })).due,
    ).toBe(0);
    expect(orderMoney(order({ payment_status: "lunas" })).due).toBe(0);
  });

  it("adds shipping and subtracts discount", () => {
    expect(
      orderMoney(order({ shipping_fee: 10000, discount: 5000 })).total,
    ).toBe(105000);
  });
});

describe("attentionRows", () => {
  it("is empty when nothing waits", () => {
    const rows = attentionRows(
      [po({ closes_at: "2026-11-30T00:00:00Z" })],
      [order({ status: "selesai", payment_status: "lunas" })],
      NOW,
    );
    expect(rows).toEqual([]);
  });

  it("lists new orders first, then closing PO, shipping and unpaid, with links", () => {
    const rows = attentionRows(
      [po({})],
      [
        order({ id: "a", status: "baru" }),
        order({
          id: "b",
          status: "dikonfirmasi",
          fulfillment: "delivery",
          shipping_fee: null,
        }),
      ],
      NOW,
    );
    expect(rows.map((r) => r.kind)).toEqual([
      "baru",
      "tutup",
      "ongkir",
      "belum-bayar",
    ]);
    expect(rows[0].href).toBe("/dashboard/po/po1?filter=baru");
    expect(rows[1].amount).toBe(10);
    expect(rows[3]).toMatchObject({ count: 2, amount: 200000 });
  });

  it("ignores cancelled orders and flat-shipping POs", () => {
    const rows = attentionRows(
      [po({ shipping_mode: "flat", closes_at: "2026-12-01T00:00:00Z" })],
      [
        order({ id: "a", status: "batal" }),
        order({
          id: "b",
          status: "siap",
          fulfillment: "delivery",
          payment_status: "lunas",
        }),
      ],
      NOW,
    );
    expect(rows).toEqual([]);
  });

  it("does not warn about a PO that is already closed", () => {
    const rows = attentionRows(
      [po({ status: "closed", closes_at: "2026-10-29T01:00:00Z" })],
      [order({ status: "selesai", payment_status: "lunas" })],
      NOW,
    );
    expect(rows.find((r) => r.kind === "tutup")).toBeUndefined();
  });
});

describe("agenda", () => {
  it("groups today and tomorrow per PO and counts what is not ready", () => {
    const rows = agenda(
      [po({})],
      [
        order({
          id: "a",
          delivery_date: "2026-10-29",
          fulfillment: "delivery",
          status: "diproses",
        }),
        order({
          id: "b",
          delivery_date: "2026-10-29",
          fulfillment: "pickup",
          status: "siap",
        }),
        order({ id: "c", delivery_date: "2026-10-30", status: "baru" }),
        order({ id: "d", delivery_date: "2026-10-29", status: "selesai" }),
        order({ id: "e", delivery_date: "2026-11-05", status: "baru" }),
      ],
      "2026-10-29",
    );
    expect(rows).toEqual([
      {
        poId: "po1",
        poTitle: "PO Week 2",
        date: "2026-10-29",
        delivery: 1,
        pickup: 1,
        notReady: 1,
      },
      {
        poId: "po1",
        poTitle: "PO Week 2",
        date: "2026-10-30",
        delivery: 0,
        pickup: 1,
        notReady: 1,
      },
    ]);
  });

  it("rolls over month ends", () => {
    expect(nextDay("2026-10-31")).toBe("2026-11-01");
    expect(nextDay("2026-12-31")).toBe("2027-01-01");
  });
});

describe("monthMoney and poTrend", () => {
  const orders = [
    order({ id: "a", payment_status: "lunas", delivery_date: "2026-10-10" }),
    order({
      id: "b",
      payment_status: "dp",
      paid_amount: 30000,
      delivery_date: "2026-10-20",
    }),
    order({ id: "c", status: "batal", delivery_date: "2026-10-21" }),
    order({ id: "d", delivery_date: "2026-09-30" }),
  ];

  it("sums what was received and what is still owed for the month", () => {
    expect(monthMoney(orders, "2026-10")).toEqual({
      orders: 2,
      collected: 130000,
      outstanding: 70000,
    });
  });

  it("shows the latest POs oldest first with their order value", () => {
    const rows = poTrend(
      [
        po({ id: "po1", delivery_date: "2026-10-30" }),
        po({ id: "po0", title: "PO Week 1", delivery_date: "2026-10-23" }),
      ],
      [
        order({ pre_order_id: "po0", subtotal: 50000 }),
        ...orders.map((o) => ({ ...o })),
      ],
    );
    expect(rows.map((r) => r.id)).toEqual(["po0", "po1"]);
    expect(rows[0]).toMatchObject({ orders: 1, value: 50000 });
    expect(rows[1].orders).toBe(3);
  });
});
