import { describe, expect, it } from "vitest";
import {
  askOwnerMessage,
  displayWa,
  normalizeWa,
  orderMessage,
  waLink,
  waSearchKey,
} from "./whatsapp";

describe("normalizeWa", () => {
  it.each([
    ["0812-3456-7890", "6281234567890"],
    ["+62 812 3456 7890", "6281234567890"],
    ["6281234567890", "6281234567890"],
    ["81234567890", "6281234567890"],
  ])("%s → %s", (input, expected) => {
    expect(normalizeWa(input)).toBe(expected);
  });

  it.each(["", "12345", "0812", "+1 555 0100 2000", "62123"])(
    "rejects %j",
    (input) => {
      expect(normalizeWa(input)).toBeNull();
    },
  );
});

describe("whatsapp links and messages", () => {
  it("displays numbers in local format", () => {
    expect(displayWa("6281234567890")).toBe("0812-3456-7890");
  });

  it("encodes the prefilled text", () => {
    expect(waLink("6281234567890", "Halo & salam")).toBe(
      "https://wa.me/6281234567890?text=Halo%20%26%20salam",
    );
  });

  const base = {
    storeName: "Dapur Demo",
    poTitle: "PO Lebaran",
    code: "7K3PQ",
    customerName: "Rina",
    customerWa: "6281234567890",
    deliveryDate: "2026-10-25",
    items: [{ name: "Nastar", qty: 2, price: 120000 }],
    subtotal: 240000,
    orderUrl: "https://larisin.id/dapur-demo/pesanan/7K3PQ?t=abc",
  };

  it("builds the pickup order message", () => {
    const text = orderMessage({
      ...base,
      fulfillment: "pickup",
      pickupAddress: "Jl. Melati 3",
    });
    expect(text).toContain("*#7K3PQ*");
    expect(text).toContain("• Nastar × 2 = Rp 240.000");
    expect(text).toContain("Tanggal: Minggu, 25 Okt 2026");
    expect(text).toContain("Ambil sendiri di Jl. Melati 3");
    expect(text).not.toContain("Ongkir");
    expect(text).toContain(base.orderUrl);
  });

  it("lists add-ons under their menu and prices them per portion", () => {
    const text = orderMessage({
      ...base,
      fulfillment: "pickup",
      items: [
        {
          name: "Dimsum",
          qty: 2,
          price: 25000,
          addons: [{ name: "Mentai", price: 5000 }],
        },
      ],
    });
    expect(text).toContain("• Dimsum × 2 = Rp 60.000\n   + Mentai");
  });

  it("builds the delivery order message with pending shipping", () => {
    const text = orderMessage({
      ...base,
      fulfillment: "delivery",
      address: "Jl. Mawar 2",
      addressNote: "pagar hijau",
      notes: "tanpa kacang",
    });
    expect(text).toContain("Diantar ke: Jl. Mawar 2 (pagar hijau)");
    expect(text).toContain("Ongkir: menunggu konfirmasi");
    const flat = orderMessage({
      ...base,
      fulfillment: "delivery",
      address: "Jl. A",
      shipping: 10000,
    });
    expect(flat).toContain("Ongkir: Rp 10.000");
    expect(flat).toContain(
      `*Total: Rp ${(base.subtotal + 10000).toLocaleString("id-ID")}*`,
    );
    const free = orderMessage({
      ...base,
      fulfillment: "delivery",
      address: "Jl. A",
      shipping: "free",
    });
    expect(free).toContain("Ongkir: gratis");
    expect(text).toContain("Catatan: tanpa kacang");
  });

  it("builds the ask-owner message", () => {
    expect(
      askOwnerMessage({
        storeName: "Dapur Demo",
        poTitle: "PO Lebaran",
        reason: "po_closed",
        deliveryDate: "2026-10-25",
        items: [{ name: "Brownies", qty: 3 }],
      }),
    ).toBe(
      "Halo Dapur Demo, saya mau pesan Brownies 3 untuk Minggu, 25 Okt 2026 (PO Lebaran), tapi PO-nya sudah tutup. Apakah masih bisa?",
    );
  });
});

describe("waSearchKey", () => {
  it.each([
    ["0812-34", "6281234"],
    ["+62 812 34", "6281234"],
    ["62812", "62812"],
    ["81234", "6281234"],
    ["0", "62"],
  ])("%s → %s", (input, expected) => {
    expect(waSearchKey(input)).toBe(expected);
  });

  it.each(["", "   ", "---", "Rina", "Rina 0812", "budi_2"])(
    "%j dicari sebagai nama (null)",
    (input) => {
      expect(waSearchKey(input)).toBeNull();
    },
  );
});
