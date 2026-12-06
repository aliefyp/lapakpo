import { describe, expect, it } from "vitest";
import type { OverviewPo } from "./overview";
import type { CurrentCosts } from "./profit";
import {
  addonReport,
  alignEnd,
  change,
  chartLast,
  lapsedCustomers,
  loyalCustomers,
  menuReport,
  poRows,
  rangeMonths,
  summarize,
  trend,
  type HistoryOrder,
  type ReportOrder,
} from "./laporan";

const NO_COSTS: CurrentCosts = { products: new Map(), addons: new Map() };

const po = (over: Partial<OverviewPo> & { id: string }): OverviewPo => ({
  title: "PO",
  status: "closed",
  closes_at: "2026-11-01T00:00:00Z",
  delivery_date: "2026-12-06",
  shipping_mode: "flat",
  ...over,
});

let seq = 0;
const line = (
  name: string,
  qty: number,
  price: number,
  hpp: number | null = null,
  poItemId = `item-${name}`,
  addons: {
    id: string;
    name: string;
    price: number;
    hpp: number | null;
  }[] = [],
) => ({
  productId: null,
  productName: name,
  qty,
  price,
  hpp,
  addons,
  poItemId,
});

const order = (
  pre_order_id: string,
  lines: ReportOrder["lines"],
  over: Partial<ReportOrder> = {},
): ReportOrder => ({
  id: `o${++seq}`,
  pre_order_id,
  status: "selesai",
  payment_status: "lunas",
  paid_amount: 0,
  subtotal: lines.reduce(
    (s, l) => s + l.qty * (l.price + l.addons.reduce((a, b) => a + b.price, 0)),
    0,
  ),
  shipping_fee: 0,
  discount: 0,
  customer_name: "Ayu",
  customer_wa: "6281500000001",
  lines,
  ...over,
});

describe("rangeMonths and chartLast", () => {
  it("lists the months of a range, oldest first", () => {
    expect(rangeMonths("2026-12", 3)).toEqual([
      "2026-10",
      "2026-11",
      "2026-12",
    ]);
    expect(rangeMonths("2026-01", 2)).toEqual(["2025-12", "2026-01"]);
  });

  it("keeps monthly bars on the current month while the month is in view", () => {
    expect(chartLast("2026-12", 1, "2026-12", 6)).toBe("2026-12");
    expect(chartLast("2026-11", 1, "2026-12", 6)).toBe("2026-12");
    expect(chartLast("2026-07", 1, "2026-12", 6)).toBe("2026-12");
    // Juni tidak muat di Juli–Desember: grafik jadi Juni–November.
    expect(chartLast("2026-06", 1, "2026-12", 6)).toBe("2026-11");
  });

  it("lines 3-month bars up with the viewed period and keeps them in place", () => {
    // Okt–Des dilihat: batang terakhir Okt–Des.
    expect(chartLast("2026-12", 3, "2026-12", 4)).toBe("2026-12");
    // Jul–Sep dilihat: grafik tetap berakhir di Okt–Des.
    expect(chartLast("2026-09", 3, "2026-12", 4)).toBe("2026-12");
    // Periode yang tidak sejajar dengan bulan ini tetap utuh: Agu–Okt, lalu Nov–Jan tidak ada.
    expect(chartLast("2026-10", 3, "2026-12", 4)).toBe("2026-10");
    // Jan–Mar 2025 sudah keluar dari 4 batang terakhir: grafik bergeser.
    expect(chartLast("2025-03", 3, "2026-12", 4)).toBe("2025-12");
  });

  it("does the same for yearly bars", () => {
    expect(chartLast("2026-12", 12, "2026-12", 3)).toBe("2026-12");
    expect(chartLast("2024-12", 12, "2026-12", 3)).toBe("2026-12");
    expect(chartLast("2022-12", 12, "2026-12", 3)).toBe("2024-12");
  });
});

describe("summarize", () => {
  const pos = [
    po({ id: "dec", delivery_date: "2026-12-08" }),
    po({ id: "nov", delivery_date: "2026-11-20" }),
  ];

  it("counts orders, revenue, average and distinct customers for the months", () => {
    const orders = [
      order("dec", [line("Risoles", 2, 45_000)], { shipping_fee: 10_000 }),
      order("dec", [line("Bolu", 1, 70_000)], { customer_wa: "6281500000002" }),
      order("dec", [line("Bolu", 9, 70_000)], { status: "batal" }),
      order("nov", [line("Bolu", 1, 70_000)]),
    ];
    const s = summarize(pos, orders, NO_COSTS, ["2026-12"]);
    expect(s).toMatchObject({
      pos: 1,
      orders: 2,
      omzet: 170_000,
      average: 85_000,
      customers: 2,
    });
    expect(s.noCost).toBe(true);
  });

  it("reports profit, and marks it partial when some menus have no cost", () => {
    const orders = [
      order("dec", [
        line("Risoles", 2, 45_000, 30_000),
        line("Bolu", 1, 70_000),
      ]),
    ];
    const s = summarize(pos, orders, NO_COSTS, ["2026-12"]);
    expect(s.noCost).toBe(false);
    expect(s.complete).toBe(false);
    expect(s.missing).toEqual(["Bolu"]);
    expect(s.profit).toBe(160_000 - 60_000);
  });

  it("gives no change when there is nothing to compare with", () => {
    expect(change(150, 100)).toBeCloseTo(0.5);
    expect(change(100, 0)).toBeNull();
  });
});

describe("menuReport", () => {
  const pos = [
    po({ id: "dec", delivery_date: "2026-12-08" }),
    po({ id: "nov", delivery_date: "2026-11-20" }),
  ];
  const items = [
    { id: "dec-ris", pre_order_id: "dec", quota: 10 },
    { id: "dec-bolu", pre_order_id: "dec", quota: 20 },
    { id: "dec-brw", pre_order_id: "dec", quota: null },
  ];

  it("ranks menus and flags best sellers, thin margins and slow sellers", () => {
    const orders = [
      order("dec", [line("Risoles", 10, 45_000, 30_000, "dec-ris")]),
      order("dec", [line("Bolu", 4, 70_000, 60_000, "dec-bolu")]),
      order("dec", [line("Brownies", 1, 85_000, null, "dec-brw")]),
      order("nov", [line("Risoles", 4, 45_000, 30_000, "nov-ris")]),
    ];
    const rows = menuReport(
      pos,
      orders,
      items,
      NO_COSTS,
      ["2026-12"],
      ["2026-11"],
    );
    expect(rows.map((r) => r.name)).toEqual(["Risoles", "Bolu", "Brownies"]);

    const [ris, bolu, brw] = rows;
    expect(ris).toMatchObject({
      qty: 10,
      previousQty: 4,
      sellThrough: 1,
      flags: ["laris"],
    });
    // Margin Bolu (70rb - 60rb) / 70rb ≈ 14%, dan baru 4 dari 20 terjual.
    expect(bolu.flags).toEqual(["margin-tipis", "kurang-laku"]);
    // Tanpa kuota dan tanpa HPP: tidak ada persentase dan tidak ada penanda.
    expect(brw).toMatchObject({ sellThrough: null, profit: null, flags: [] });
  });
});

describe("addonReport", () => {
  it("shows how often an add-on is chosen on the menu it belongs to", () => {
    const pos = [po({ id: "dec" })];
    const keju = { id: "k", name: "Taburan keju", price: 5_000, hpp: null };
    const orders = [
      order("dec", [line("Bolu", 2, 70_000, null, "b", [keju])]),
      order("dec", [line("Bolu", 3, 70_000, null, "b")]),
    ];
    expect(addonReport(pos, orders, ["2026-12"])).toEqual([
      { name: "Taburan keju", qty: 2, menu: "Bolu", share: 0.4 },
    ]);
  });
});

describe("customers", () => {
  const pos = [
    po({ id: "sep", delivery_date: "2026-09-10" }),
    po({ id: "okt", delivery_date: "2026-10-10" }),
    po({ id: "nov", delivery_date: "2026-11-10" }),
    po({ id: "nov2", delivery_date: "2026-11-25" }),
    po({ id: "open", status: "open", delivery_date: "2026-12-08" }),
  ];

  it("ranks loyal customers by spend in the range", () => {
    const orders = [
      order("nov", [line("Bolu", 1, 70_000)], {
        customer_wa: "A",
        customer_name: "Ayu",
      }),
      order("nov2", [line("Bolu", 1, 70_000)], {
        customer_wa: "A",
        customer_name: "Ayu S.",
      }),
      order("nov", [line("Brownies", 2, 85_000)], {
        customer_wa: "B",
        customer_name: "Tono",
      }),
      order("sep", [line("Bolu", 9, 70_000)], {
        customer_wa: "C",
        customer_name: "Lama",
      }),
    ];
    expect(loyalCustomers(pos, orders, ["2026-11"])).toEqual([
      {
        wa: "B",
        name: "Tono",
        orders: 1,
        total: 170_000,
        lastDate: "2026-11-10",
      },
      {
        wa: "A",
        name: "Ayu S.",
        orders: 2,
        total: 140_000,
        lastDate: "2026-11-25",
      },
    ]);
  });

  it("finds regulars who skipped the last two finished POs, ignoring open ones", () => {
    const h = (
      pre_order_id: string,
      wa: string,
      status = "selesai",
    ): HistoryOrder => ({
      pre_order_id,
      status,
      customer_name: wa,
      customer_wa: wa,
    });
    const history = [
      // Lusi rutin di September–Oktober, lalu hilang.
      h("sep", "Lusi"),
      h("okt", "Lusi"),
      // Ayu ikut PO terakhir yang selesai.
      h("okt", "Ayu"),
      h("nov2", "Ayu"),
      // Joko hanya sekali: belum dianggap rutin.
      h("sep", "Joko"),
      // Dewi punya dua pesanan, tapi satu batal: belum dianggap rutin.
      h("sep", "Dewi"),
      h("okt", "Dewi", "batal"),
    ];
    const isOpen = (p: OverviewPo) => p.status === "open";
    expect(lapsedCustomers(pos, history, isOpen).map((c) => c.wa)).toEqual([
      "Lusi",
    ]);
  });
});

describe("poRows", () => {
  it("lists POs of the range by delivery date with orders, unpaid and profit", () => {
    const pos = [
      po({ id: "b", title: "Akhir", delivery_date: "2026-11-25" }),
      po({ id: "a", title: "Awal", delivery_date: "2026-10-10" }),
      po({ id: "x", title: "Luar", delivery_date: "2026-09-10" }),
    ];
    const orders = [
      order("a", [line("Risoles", 2, 45_000, 30_000)]),
      order("b", [line("Bolu", 1, 70_000)], { payment_status: "belum_bayar" }),
    ];
    const rows = poRows(pos, orders, NO_COSTS, ["2026-10", "2026-11"]);
    expect(rows.map((r) => r.title)).toEqual(["Awal", "Akhir"]);
    expect(rows[0]).toMatchObject({
      orders: 1,
      omzet: 90_000,
      unpaid: 0,
      profit: 30_000,
    });
    expect(rows[1]).toMatchObject({ unpaid: 70_000, profit: null });
  });
});

describe("trend", () => {
  it("sums each bar over its whole period", () => {
    const pos = [
      po({ id: "aug", delivery_date: "2026-08-10" }),
      po({ id: "okt", delivery_date: "2026-10-10" }),
      po({ id: "nov", delivery_date: "2026-11-10" }),
    ];
    const orders = [
      order("aug", [line("Bolu", 1, 70_000)]),
      order("okt", [line("Bolu", 1, 70_000)]),
      order("nov", [line("Bolu", 2, 70_000)]),
    ];
    const bars = trend(pos, orders, NO_COSTS, "2026-12", 3, 2);
    expect(bars.map((b) => [b.end, b.orders, b.omzet, b.pos])).toEqual([
      ["2026-09", 1, 70_000, 1],
      ["2026-12", 2, 210_000, 2],
    ]);
  });
});

describe("alignEnd", () => {
  it("snaps a month to the period that contains it, counted back from this month", () => {
    expect(alignEnd("2026-11", 3, "2026-12")).toBe("2026-12");
    expect(alignEnd("2026-10", 3, "2026-12")).toBe("2026-12");
    expect(alignEnd("2026-09", 3, "2026-12")).toBe("2026-09");
    expect(alignEnd("2026-03", 6, "2026-12")).toBe("2026-06");
    expect(alignEnd("2025-07", 12, "2026-12")).toBe("2025-12");
    expect(alignEnd("2026-08", 1, "2026-12")).toBe("2026-08");
  });
});
