import { describe, expect, it } from "vitest";
import { deviceLabel, orderPush } from "./push";

const order = {
  id: "o1",
  code: "AB12",
  pre_order_id: "po1",
  customer_name: "Rina",
  total: 120000,
  items: [
    { product_name: "Risoles Mayo", qty: 2 },
    { product_name: "Bolu", qty: 1 },
  ],
};

describe("orderPush", () => {
  it("summarises the order and opens its PO", () => {
    expect(orderPush(order)).toEqual({
      title: "Pesanan baru #AB12",
      body: "Rina · Rp 120.000 · 2× Risoles Mayo, 1× Bolu",
      url: "/dashboard/po/po1",
      tag: "pesanan-AB12",
    });
  });

  it("truncates a long item list", () => {
    const long = {
      ...order,
      items: Array.from({ length: 30 }, (_, i) => ({
        product_name: `Menu nomor ${i}`,
        qty: 1,
      })),
    };
    const { body } = orderPush(long);
    expect(body.length).toBeLessThanOrEqual(160);
    expect(body.endsWith("…")).toBe(true);
  });
});

describe("deviceLabel", () => {
  it.each([
    [
      "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36",
      "Chrome di Android",
    ],
    [
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
      "Safari di iPhone",
    ],
    [
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36 Edg/141.0.0.0",
      "Edge di Windows",
    ],
    [
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36",
      "Chrome di Mac",
    ],
    ["", "Browser"],
  ])("labels %#", (ua, label) => {
    expect(deviceLabel(ua)).toBe(label);
  });
});
