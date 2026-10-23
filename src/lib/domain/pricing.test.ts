import { describe, expect, it } from "vitest";
import { orderTotals } from "./pricing";

const lines = [
  { price: 85000, qty: 2 },
  { price: 45000, qty: 1 },
];

describe("orderTotals", () => {
  it("adds shipping and subtracts discount", () => {
    expect(orderTotals({ lines, shippingFee: 10000, discount: 5000 })).toEqual({
      subtotal: 215000,
      total: 220000,
      paid: 0,
      due: 220000,
    });
  });

  it("tracks down payments and full payment", () => {
    expect(
      orderTotals({ lines, paymentStatus: "dp", paidAmount: 100000 }),
    ).toMatchObject({
      paid: 100000,
      due: 115000,
    });
    expect(
      orderTotals({ lines, paymentStatus: "dp", paidAmount: 999999 }).due,
    ).toBe(0);
    expect(
      orderTotals({ lines, paymentStatus: "lunas", paidAmount: 0 }).due,
    ).toBe(0);
  });
});
