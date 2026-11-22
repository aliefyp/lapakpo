import { describe, expect, it } from "vitest";
import { shippingFree, shippingPending } from "./shipping";

describe("ongkir", () => {
  const unset = { fulfillment: "delivery" as const, shipping_fee: null };

  it("waits for the owner only while the fee is unset", () => {
    expect(shippingPending(unset)).toBe(true);
    expect(shippingPending({ ...unset, shipping_fee: 0 })).toBe(false);
    expect(shippingPending({ ...unset, shipping_fee: 8000 })).toBe(false);
    expect(shippingPending({ ...unset, status: "batal" })).toBe(false);
    expect(shippingPending({ ...unset, fulfillment: "pickup" })).toBe(false);
  });

  it("reads a recorded zero as free delivery", () => {
    expect(shippingFree({ ...unset, shipping_fee: 0 })).toBe(true);
    expect(shippingFree(unset)).toBe(false);
    expect(shippingFree({ ...unset, shipping_fee: 8000 })).toBe(false);
    expect(
      shippingFree({ ...unset, fulfillment: "pickup", shipping_fee: 0 }),
    ).toBe(false);
  });
});
