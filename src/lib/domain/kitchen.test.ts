import { describe, expect, it } from "vitest";
import {
  attention,
  customerChatText,
  matchesFilter,
  matchesSearch,
  daySummary,
  deliveryText,
  nextStatus,
  previousStatus,
  productionRecap,
  quotaRecap,
  recapText,
  totalOf,
  type KitchenOrder,
} from "./kitchen";

const base: KitchenOrder = {
  code: "AAAAA",
  customer_name: "Rina",
  customer_wa: "6281234567890",
  fulfillment: "delivery",
  address: "Jl. Mawar 2",
  address_note: "pagar hijau",
  time_note: null,
  notes: null,
  status: "baru",
  payment_status: "belum_bayar",
  paid_amount: 0,
  shipping_fee: 10000,
  discount: 0,
  items: [
    { product_name: "Risoles", price: 45000, qty: 2 },
    { product_name: "Bolu", price: 70000, qty: 1 },
  ],
};

const orders: KitchenOrder[] = [
  base,
  {
    ...base,
    code: "BBBBB",
    customer_name: "Budi",
    fulfillment: "pickup",
    address: null,
    address_note: null,
    shipping_fee: 0,
    payment_status: "lunas",
    items: [{ product_name: "Risoles", price: 45000, qty: 3 }],
  },
  {
    ...base,
    code: "CCCCC",
    status: "batal",
    items: [{ product_name: "Bolu", price: 70000, qty: 9 }],
  },
];

describe("nextStatus", () => {
  it("walks the kitchen flow and skips delivery for pickups", () => {
    expect(nextStatus("baru", "pickup")).toBe("dikonfirmasi");
    expect(nextStatus("siap", "pickup")).toBe("selesai");
    expect(nextStatus("siap", "delivery")).toBe("dikirim");
    expect(nextStatus("dikirim", "delivery")).toBe("selesai");
    expect(nextStatus("selesai", "delivery")).toBeNull();
    expect(nextStatus("batal", "delivery")).toBeNull();
  });

  it("can step back to undo a mistaken tap", () => {
    for (const fulfillment of ["pickup", "delivery"] as const) {
      for (const status of [
        "baru",
        "dikonfirmasi",
        "diproses",
        "siap",
        "dikirim",
      ] as const) {
        if (fulfillment === "pickup" && status === "dikirim") continue; // ambil tidak pernah dikirim
        const next = nextStatus(status, fulfillment);
        if (next) expect(previousStatus(next, fulfillment)).toBe(status);
      }
    }
    expect(previousStatus("baru", "pickup")).toBeNull();
    expect(previousStatus("batal", "pickup")).toBeNull();
  });
});

describe("day summary and recap", () => {
  it("ignores cancelled orders", () => {
    expect(daySummary(orders)).toEqual({
      count: 2,
      delivery: 1,
      pickup: 1,
      total: 170000 + 135000,
    });
    expect(productionRecap(orders)).toEqual([
      { name: "Risoles", qty: 5, addons: [] },
      { name: "Bolu", qty: 1, addons: [] },
    ]);
  });

  const po = { title: "PO Sabtu", delivery_date: "2026-10-24" };

  it("renders copyable recap text", () => {
    expect(recapText(po, orders)).toBe(
      "*Rekap produksi PO Sabtu*\nKirim Sab, 24 Okt · 2 pesanan\n\n• Risoles: 5\n• Bolu: 1",
    );
  });

  it("renders the delivery list with amounts to collect", () => {
    const text = deliveryText(po, orders);
    expect(text).toMatch(/^\*Daftar antar PO Sabtu\*\nKirim Sab, 24 Okt\n/);
    expect(text).toContain("1. Rina (0812-3456-7890) #AAAAA");
    expect(text).toContain("   Jl. Mawar 2 (pagar hijau)");
    expect(text).toContain("   Risoles ×2, Bolu ×1");
    expect(text).toContain("   Belum bayar, tagih Rp 170.000");
    expect(text).toContain(
      "*Ambil sendiri*\n1. Budi #BBBBB: Risoles ×3 · Lunas",
    );
    expect(text).not.toContain("CCCCC");
    expect(text).not.toContain("Peta:");
  });

  it("adds a maps link when the customer marked a point", () => {
    const text = deliveryText(po, [
      { ...base, address_lat: -6.2, address_lng: 106.8 },
    ]);
    expect(text).toContain(
      "   Jl. Mawar 2 (pagar hijau)\n   Peta: https://www.google.com/maps/search/?api=1&query=-6.2,106.8\n",
    );
  });

  it("names each order's date when the list spans several dates", () => {
    const text = deliveryText(
      { ...po, delivery_dates: ["2026-10-24", "2026-10-25"] },
      [
        { ...orders[0], delivery_date: "2026-10-25" },
        { ...orders[1], delivery_date: "2026-10-24" },
      ],
    );
    expect(text).toContain("Kirim Sab, 24 Okt · Min, 25 Okt");
    expect(text).toContain("1. Rina (0812-3456-7890) #AAAAA · Min, 25 Okt");
    expect(text).toContain("1. Budi #BBBBB · Sab, 24 Okt: Risoles ×3");
  });
});

describe("quota recap and attention", () => {
  it("lists every PO menu line against its quota", () => {
    expect(
      quotaRecap(orders, [
        { name: "Bolu", quota: 10 },
        { name: "Nastar", quota: null },
      ]),
    ).toEqual([
      { name: "Risoles", qty: 5, addons: [], quota: null },
      { name: "Bolu", qty: 1, addons: [], quota: 10 },
      { name: "Nastar", qty: 0, addons: [], quota: null },
    ]);
  });

  it("counts what still waits on the owner, without cancelled orders", () => {
    expect(attention(orders)).toEqual({
      waiting: 2,
      unpaidCount: 1,
      unpaidTotal: 170000,
      missingShipping: 0,
    });
  });
});

describe("filter and search", () => {
  it("filters live orders by what waits on the owner", () => {
    const codes = (f: Parameters<typeof matchesFilter>[1]) =>
      orders.filter((o) => matchesFilter(o, f)).map((o) => o.code);
    expect(codes(null)).toEqual(["AAAAA", "BBBBB", "CCCCC"]);
    expect(codes("baru")).toEqual(["AAAAA", "BBBBB"]);
    expect(codes("belum-bayar")).toEqual(["AAAAA"]);
    expect(codes("ongkir")).toEqual([]);
  });

  it("searches by name, code and menu item", () => {
    const codes = (q: string) =>
      orders.filter((o) => matchesSearch(o, q)).map((o) => o.code);
    expect(codes("budi")).toEqual(["BBBBB"]);
    expect(codes("#ccccc")).toEqual(["CCCCC"]);
    expect(codes("bolu")).toEqual(["AAAAA", "CCCCC"]);
    expect(codes("  ")).toEqual(["AAAAA", "BBBBB", "CCCCC"]);
  });
});

describe("add-on", () => {
  const mentai = { id: "m", name: "Mentai", price: 5000 };
  const keju = { id: "k", name: "Keju", price: 3000 };
  const withAddons: KitchenOrder = {
    ...base,
    code: "DDDDD",
    customer_name: "Dina",
    items: [
      { product_name: "Dimsum", price: 25000, qty: 2, addons: [mentai, keju] },
      { product_name: "Dimsum", price: 25000, qty: 1, addons: [mentai] },
      { product_name: "Dimsum", price: 25000, qty: 1 },
    ],
  };

  it("prices add-ons per portion", () => {
    // 2 × 33.000 + 30.000 + 25.000
    expect(totalOf(withAddons).subtotal).toBe(121000);
  });

  it("breaks the production recap down by add-on", () => {
    expect(productionRecap([withAddons])).toEqual([
      {
        name: "Dimsum",
        qty: 4,
        addons: [
          { name: "Mentai", qty: 3 },
          { name: "Keju", qty: 2 },
        ],
      },
    ]);
    expect(
      recapText({ title: "PO", delivery_date: "2026-10-24" }, [withAddons]),
    ).toContain("• Dimsum: 4\n   + Mentai: 3\n   + Keju: 2");
  });

  it("finds orders by add-on name", () => {
    expect(matchesSearch(withAddons, "mentai")).toBe(true);
  });
});

describe("customerChatText", () => {
  const ctx = {
    storeName: "Dapur Demo",
    deliveryDate: "2026-10-25",
    paymentInfo: "Transfer BCA 123 a.n. Dapur Demo",
  };

  it("lists the items and the bill for a new order, with payment info", () => {
    const text = customerChatText(base, ctx);
    expect(text).toContain("Halo Kak Rina");
    expect(text).toContain("di Dapur Demo");
    expect(text).toContain("*#AAAAA*");
    expect(text).toContain("• Risoles × 2");
    expect(text).toContain("Total pembayaran: Rp 170.000");
    expect(text).toContain("Transfer BCA 123 a.n. Dapur Demo");
    expect(text).toContain("Mohon dicek");
  });

  it("asks only for the remainder after a down payment", () => {
    const text = customerChatText(
      { ...base, status: "diproses", payment_status: "dp", paid_amount: 50000 },
      ctx,
    );
    expect(text).toContain("sedang kami siapkan");
    expect(text).toContain("Sisa pembayaran: Rp 120.000");
    expect(text).not.toContain("Total pembayaran");
  });

  it("drops the bill once paid and words ready by fulfillment", () => {
    const paid = {
      ...base,
      payment_status: "lunas" as const,
      status: "siap" as const,
    };
    expect(customerChatText(paid, ctx)).toContain("segera kami antar");
    expect(customerChatText(paid, ctx)).not.toContain("pembayaran");
    expect(customerChatText({ ...paid, fulfillment: "pickup" }, ctx)).toContain(
      "sudah siap diambil",
    );
  });

  it("says shipping is still to be confirmed on dynamic POs", () => {
    const text = customerChatText({ ...base, shipping_fee: null }, ctx);
    expect(text).toContain("Ongkir belum termasuk");
  });

  it("still bills a finished order that is unpaid, with the payment info", () => {
    const text = customerChatText({ ...base, status: "selesai" }, ctx);
    expect(text).toContain("sudah selesai");
    expect(text).toContain("Total pembayaran: Rp 170.000");
    expect(text).toContain("Pembayaran ke:");
    expect(text).toContain("Transfer BCA 123 a.n. Dapur Demo");
    expect(text).not.toContain("Ongkir belum termasuk");
  });

  it("has no bill for a paid finished order", () => {
    const text = customerChatText(
      { ...base, status: "selesai", payment_status: "lunas" },
      ctx,
    );
    expect(text).not.toContain("pembayaran");
    expect(text).not.toContain("Transfer BCA");
  });

  it("never bills a cancelled order", () => {
    const text = customerChatText({ ...base, status: "batal" }, ctx);
    expect(text).not.toContain("pembayaran");
    expect(text).not.toContain("Transfer BCA");
  });

  it("closes every message with a thank-you", () => {
    for (const status of [
      "baru",
      "dikonfirmasi",
      "diproses",
      "siap",
      "dikirim",
      "selesai",
    ] as const) {
      const text = customerChatText({ ...base, status }, ctx);
      expect(text.endsWith("Terima kasih sudah memesan di Dapur Demo.")).toBe(
        true,
      );
    }
    expect(customerChatText({ ...base, status: "batal" }, ctx)).toMatch(
      /Terima kasih atas pengertiannya\.$/,
    );
  });

  it("links to the customer order page when the store URL and token are known", () => {
    const text = customerChatText(
      { ...base, access_token: "tok123" },
      { ...ctx, storeUrl: "https://larisin.id/dapur-demo" },
    );
    expect(text).toContain("Lihat detail dan status pesanan:");
    expect(text).toContain(
      "https://larisin.id/dapur-demo/pesanan/AAAAA?t=tok123",
    );
    expect(text.endsWith("Terima kasih sudah memesan di Dapur Demo.")).toBe(
      true,
    );
  });

  it("leaves the link out without a token or store URL", () => {
    expect(
      customerChatText({ ...base, access_token: "tok123" }, ctx),
    ).not.toContain("/pesanan/");
    expect(
      customerChatText(base, { ...ctx, storeUrl: "https://larisin.id/x" }),
    ).not.toContain("/pesanan/");
  });

  it("works without any store context", () => {
    expect(customerChatText(base)).toContain("Terima kasih sudah memesan.");
  });
});
