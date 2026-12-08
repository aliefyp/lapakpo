import { describe, expect, it } from "vitest";
import { exportSheets, localDateTime, type ExportOrder } from "./ekspor";
import { reportPeriod } from "./laporan";

const base: ExportOrder = {
  code: "AAAAA",
  created_at: "2026-12-01T03:15:00Z",
  delivery_date: "2026-12-05",
  pre_order_id: "po1",
  customer_name: "Rina",
  customer_wa: "6281234567890",
  fulfillment: "delivery",
  address: "Jl. Mawar 2",
  address_note: "pagar hijau",
  address_lat: -6.2,
  address_lng: 106.8,
  notes: "tanpa saus",
  status: "selesai",
  payment_status: "dp",
  payment_method: "transfer",
  paid_amount: 50000,
  shipping_fee: 10000,
  discount: 5000,
  items: [
    {
      product_name: "Dimsum",
      price: 25000,
      qty: 2,
      hpp: 12000,
      addons: [{ id: "m", name: "Mentai", price: 5000 }],
    },
    { product_name: "Bolu", price: 70000, qty: 1, hpp: null, addons: [] },
  ],
};

const orders: ExportOrder[] = [
  base,
  {
    ...base,
    code: "BBBBB",
    created_at: "2026-11-30T10:00:00Z",
    customer_name: "Budi",
    fulfillment: "pickup",
    address: null,
    address_note: null,
    address_lat: null,
    address_lng: null,
    notes: null,
    payment_status: "lunas",
    payment_method: null,
    shipping_fee: null,
    discount: 0,
    items: [
      { product_name: "Bolu", price: 70000, qty: 2, hpp: null, addons: [] },
    ],
  },
  {
    ...base,
    code: "CCCCC",
    pre_order_id: "po2",
    delivery_date: "2026-12-12",
    status: "batal",
    payment_status: "belum_bayar",
  },
];
const pos = [
  { id: "po1", title: "PO Sabtu" },
  { id: "po2", title: "PO Natal" },
];

const sheet = (name: string) =>
  exportSheets(orders, pos, "Asia/Jakarta").find((s) => s.name === name)!;
const column = (name: string, header: string) =>
  sheet(name).columns.findIndex((c) => c.header === header);

describe("exportSheets", () => {
  it("lists orders by delivery date then order time, with the bill", () => {
    const s = sheet("Pesanan");
    expect(s.rows.map((r) => r[0])).toEqual(["BBBBB", "AAAAA", "CCCCC"]);
    const rina = s.rows[1];
    const at = (h: string) => rina[column("Pesanan", h)];
    expect(at("Tanggal pesan")).toBe("2026-12-01 10:15");
    expect(at("PO")).toBe("PO Sabtu");
    expect(at("WhatsApp")).toBe("0812-3456-7890");
    expect(at("Cara terima")).toBe("Diantar");
    expect(at("Titik lokasi")).toBe(
      "https://www.google.com/maps/search/?api=1&query=-6.2,106.8",
    );
    expect(at("Status")).toBe("Selesai");
    expect(at("Status bayar")).toBe("DP");
    expect(at("Metode bayar")).toBe("Transfer");
    // 2 × (25.000 + 5.000) + 70.000 = 130.000; + ongkir 10.000 − diskon 5.000
    expect(at("Subtotal")).toBe(130000);
    expect(at("Total")).toBe(135000);
    expect(at("Dibayar")).toBe(50000);
    expect(at("Sisa tagihan")).toBe(85000);
  });

  it("leaves pickup address and pending shipping empty, and bills nothing on cancelled orders", () => {
    const s = sheet("Pesanan");
    const budi = s.rows[0];
    expect(budi[column("Pesanan", "Cara terima")]).toBe("Ambil sendiri");
    expect(budi[column("Pesanan", "Alamat")]).toBeNull();
    expect(budi[column("Pesanan", "Ongkir")]).toBeNull();
    const batal = s.rows[2];
    expect(batal[column("Pesanan", "Status")]).toBe("Batal");
    expect(batal[column("Pesanan", "Sisa tagihan")]).toBe(0);
  });

  it("has one row per line with add-ons priced per portion", () => {
    const s = sheet("Item");
    expect(s.rows).toHaveLength(5);
    expect(s.rows[1]).toEqual([
      "AAAAA",
      "2026-12-05",
      "PO Sabtu",
      "Rina",
      "Selesai",
      "Dimsum",
      "Mentai",
      30000,
      2,
      60000,
      12000,
      24000,
    ]);
    expect(s.rows[2].slice(5)).toEqual([
      "Bolu",
      null,
      70000,
      1,
      70000,
      null,
      null,
    ]);
  });

  it("sums each PO without cancelled orders, plus a total row", () => {
    expect(sheet("Per PO").rows).toEqual([
      ["PO Sabtu", "2026-12-05", 2, 0, 275000, 190000, 85000],
      ["PO Natal", "2026-12-12", 0, 1, 0, 0, 0],
      ["Total", null, 2, 1, 275000, 190000, 85000],
    ]);
  });

  it("has only headers when there are no orders", () => {
    for (const s of exportSheets([], [], "Asia/Jakarta"))
      expect(s.rows).toEqual([]);
  });
});

describe("helpers", () => {
  it("formats the order time in the store's timezone", () => {
    expect(localDateTime("2026-12-31T20:30:00Z", "Asia/Jayapura")).toBe(
      "2027-01-01 05:30",
    );
  });

  it("reads the report period like the Laporan page", () => {
    expect(reportPeriod({}, "2026-12")).toEqual({ end: "2026-12", span: 1 });
    expect(reportPeriod({ bulan: "2027-03" }, "2026-12")).toEqual({
      end: "2026-12",
      span: 1,
    });
    expect(reportPeriod({ bulan: "2026-11", rentang: "3" }, "2026-12")).toEqual(
      { end: "2026-12", span: 3 },
    );
    expect(reportPeriod({ bulan: "x", rentang: "5" }, "2026-12")).toEqual({
      end: "2026-12",
      span: 1,
    });
  });
});
