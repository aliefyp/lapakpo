import { describe, expect, it } from "vitest";
import {
  SAMPLE_DELIVERIES,
  SAMPLE_ORDERS,
  SAMPLE_RECAP,
  deliveryList,
  productionRecap,
} from "./sample-orders";

describe("pesanan contoh", () => {
  it("adds every sample order into the recap", () => {
    expect(SAMPLE_RECAP).toEqual([
      { name: "Dimsum Ori (isi 6)", qty: 10 },
      { name: "Camilan Tokyo 200 g", qty: 3 },
      { name: "Kaos Zodiak M", qty: 1 },
      { name: "Kaos Zodiak L", qty: 1 },
    ]);
    expect(SAMPLE_ORDERS).toHaveLength(6);
  });

  it("lists only delivered orders", () => {
    expect(SAMPLE_DELIVERIES.map((d) => d.name)).toEqual([
      "Rina",
      "Pak Budi",
      "Tia",
    ]);
  });

  it("includes an extra order in both lists", () => {
    const orders = [
      ...SAMPLE_ORDERS,
      {
        name: "Kamu",
        items: [["Kaos Zodiak M", 2]] as const,
        address: "Jl. Contoh 1",
      },
    ];
    expect(productionRecap(orders)).toContainEqual({
      name: "Kaos Zodiak M",
      qty: 3,
    });
    expect(deliveryList(orders)).toHaveLength(4);
  });
});
