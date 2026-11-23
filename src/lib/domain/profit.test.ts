import { describe, expect, it } from "vitest";
import { poProfit, type ProfitLine, type ProfitOrder } from "./profit";

const none = { products: new Map(), addons: new Map() };

const line = (patch: Partial<ProfitLine> = {}): ProfitLine => ({
  productId: "nastar",
  productName: "Nastar",
  qty: 2,
  price: 100000,
  hpp: 60000,
  addons: [],
  ...patch,
});

const order = (patch: Partial<ProfitOrder> = {}): ProfitOrder => ({
  status: "baru",
  discount: 0,
  lines: [line()],
  ...patch,
});

describe("laba kotor per PO", () => {
  it("subtracts recorded HPP, add-on HPP and discounts, skipping cancelled orders", () => {
    const result = poProfit(
      [
        order({
          discount: 10000,
          lines: [
            line({
              addons: [{ id: "keju", name: "Keju", price: 5000, hpp: 2000 }],
            }),
          ],
        }),
        order({ status: "batal", lines: [line({ qty: 10 })] }),
      ],
      none,
    );
    // Nilai: 2 × (100.000 + 5.000) − 10.000. Modal: 2 × (60.000 + 2.000).
    expect(result).toMatchObject({
      orders: 1,
      revenue: 200000,
      cost: 124000,
      profit: 76000,
      complete: true,
      noCost: false,
    });
    expect(result.margin).toBeCloseTo(0.38);
  });

  it("falls back to current catalog HPP when the order has no copy", () => {
    const result = poProfit([order({ lines: [line({ hpp: null })] })], {
      products: new Map([["nastar", 50000]]),
      addons: new Map(),
    });
    expect(result).toMatchObject({ cost: 100000, complete: true });
  });

  it("never counts a missing HPP as zero and lists what is missing", () => {
    const result = poProfit(
      [
        order({
          lines: [
            line(),
            line({ productId: "brownies", productName: "Brownies", hpp: null }),
            line({
              productId: "brownies",
              productName: "Brownies",
              hpp: null,
              addons: [
                { id: "mentai", name: "Mentai", price: 3000, hpp: null },
              ],
            }),
          ],
        }),
      ],
      none,
    );
    expect(result.complete).toBe(false);
    expect(result.noCost).toBe(false);
    expect(result.cost).toBe(120000);
    expect(result.missingProducts).toEqual([
      { id: "brownies", name: "Brownies" },
    ]);
    expect(result.missingAddons).toEqual([{ id: "mentai", name: "Mentai" }]);
  });

  it("reports no cost at all and no margin without revenue", () => {
    expect(
      poProfit([order({ lines: [line({ hpp: null })] })], none),
    ).toMatchObject({
      noCost: true,
      complete: false,
    });
    expect(poProfit([], none)).toMatchObject({ orders: 0, margin: null });
  });
});
