import { describe, expect, it } from "vitest";
import { shippingFree, shippingPending } from "./shipping";

describe("ongkir", () => {
  const delivery = { fulfillment: "delivery" as const, shipping_fee: 0 };

  it("waits for the owner only on dynamic POs", () => {
    expect(shippingPending(delivery, "dinamis")).toBe(true);
    expect(shippingPending(delivery)).toBe(true);
    expect(shippingPending(delivery, "flat")).toBe(false);
    expect(shippingPending({ ...delivery, shipping_fee: 8000 })).toBe(false);
    expect(shippingPending({ ...delivery, status: "batal" })).toBe(false);
    expect(shippingPending({ ...delivery, fulfillment: "pickup" })).toBe(false);
  });

  it("reads a zero flat fee as free delivery", () => {
    expect(shippingFree(delivery, "flat")).toBe(true);
    expect(shippingFree(delivery, "dinamis")).toBe(false);
    expect(shippingFree({ ...delivery, shipping_fee: 8000 }, "flat")).toBe(
      false,
    );
  });
});
