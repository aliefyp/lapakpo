import { describe, expect, it } from "vitest";
import {
  parsePrice,
  parseMenuRows,
  parseVisible,
  type ImportRow,
} from "./parse";

const row = (over: Partial<ImportRow> & { row: number }): ImportRow => ({
  name: "",
  category: "",
  description: "",
  price: "",
  variant: "",
  label: "",
  visible: "",
  ...over,
});

describe("parsePrice / parseVisible", () => {
  it("terima angka dan teks ber-titik", () => {
    expect(parsePrice("45000")).toBe(45000);
    expect(parsePrice("45.000")).toBe(45000);
    expect(parsePrice("")).toBeNull();
    expect(parsePrice("abc")).toBeNull();
  });

  it("kolom tampil kosong berarti tampil", () => {
    expect(parseVisible("")).toBe(true);
    expect(parseVisible("ya")).toBe(true);
    expect(parseVisible("tidak")).toBe(false);
    expect(parseVisible("0")).toBe(false);
  });
});

describe("parseMenuRows", () => {
  it("menu biasa dan menu bervarian menjadi item terpisah", () => {
    const plan = parseMenuRows(
      [
        row({ row: 2, name: "Risoles", category: "Gorengan", price: "45000" }),
        row({
          row: 3,
          name: "Kaos",
          price: "85000",
          variant: "S",
          label: "Ukuran",
        }),
        row({
          row: 4,
          name: "Kaos",
          price: "90000",
          variant: "M",
          label: "Ukuran",
          visible: "tidak",
        }),
      ],
      { names: [] },
    );
    expect(plan.errors).toEqual([]);
    expect(plan.skipped).toEqual([]);
    expect(plan.items).toEqual([
      {
        kind: "single",
        name: "Risoles",
        description: null,
        price: 45000,
        category: "Gorengan",
        is_active: true,
      },
      {
        kind: "group",
        name: "Kaos",
        label: "Ukuran",
        description: null,
        category: null,
        is_active: true,
        variants: [
          { name: "S", price: 85000, is_active: true },
          { name: "M", price: 90000, is_active: false },
        ],
      },
    ]);
  });

  it("menu yang namanya sudah ada di toko dilewati dengan alasan", () => {
    const plan = parseMenuRows(
      [row({ row: 2, name: "risoles ", price: "45000" })],
      { names: ["Risoles"] },
    );
    expect(plan.items).toEqual([]);
    expect(plan.skipped).toEqual([
      { name: "risoles", reason: "Sudah ada di menu toko." },
    ]);
    expect(plan.errors).toEqual([]);
  });

  it("baris kosong di bawah tabel diabaikan", () => {
    const plan = parseMenuRows(
      [
        row({ row: 2, name: "Donat", price: "5000" }),
        row({ row: 3 }),
        row({ row: 4 }),
      ],
      { names: [] },
    );
    expect(plan.items).toHaveLength(1);
    expect(plan.errors).toEqual([]);
  });

  it("harga kosong atau tidak angka menjadi galat per baris", () => {
    const plan = parseMenuRows(
      [
        row({ row: 2, name: "Bolu", price: "" }),
        row({ row: 3, name: "Kue", price: "gratis" }),
      ],
      { names: [] },
    );
    expect(plan.items).toEqual([]);
    expect(plan.errors).toEqual([
      { row: 2, name: "Bolu", message: "Isi harga angka." },
      { row: 3, name: "Kue", message: "Isi harga angka." },
    ]);
  });

  it("menu bervarian harus semua barisnya mengisi kolom varian", () => {
    const plan = parseMenuRows(
      [
        row({
          row: 2,
          name: "Kaos",
          price: "85000",
          variant: "S",
          label: "Ukuran",
        }),
        row({
          row: 3,
          name: "Kaos",
          price: "90000",
          variant: "",
          label: "Ukuran",
        }),
      ],
      { names: [] },
    );
    expect(plan.items).toEqual([]);
    expect(plan.errors).toEqual([
      {
        row: 3,
        name: "Kaos",
        message: "Kolom varian harus diisi di semua baris menu ini.",
      },
    ]);
  });

  it("nama kembar tanpa varian menjadi galat, bukan dua menu", () => {
    const plan = parseMenuRows(
      [
        row({ row: 2, name: "Donat", price: "5000" }),
        row({ row: 3, name: "Donat", price: "6000" }),
      ],
      { names: [] },
    );
    expect(plan.items).toEqual([]);
    expect(plan.errors.map((e) => e.row)).toEqual([3]);
  });

  it("label varian harus sama di semua baris dan wajib diisi", () => {
    const plan = parseMenuRows(
      [
        row({
          row: 2,
          name: "Kaos",
          price: "85000",
          variant: "S",
          label: "Ukuran",
        }),
        row({
          row: 3,
          name: "Kaos",
          price: "90000",
          variant: "M",
          label: "Warna",
        }),
      ],
      { names: [] },
    );
    expect(plan.items).toEqual([]);
    expect(plan.errors).toEqual([
      {
        row: 2,
        name: "Kaos",
        message: "Label varian harus sama di semua baris menu ini.",
      },
    ]);
  });

  it("varian kembar dan jumlah varian minimal dua mengikuti aturan form", () => {
    const dup = parseMenuRows(
      [
        row({
          row: 2,
          name: "Kaos",
          price: "1",
          variant: "S",
          label: "Ukuran",
        }),
        row({
          row: 3,
          name: "Kaos",
          price: "2",
          variant: "s",
          label: "Ukuran",
        }),
      ],
      { names: [] },
    );
    expect(dup.items).toEqual([]);
    expect(dup.errors.some((e) => e.message.includes("kembar"))).toBe(true);

    const single = parseMenuRows(
      [
        row({
          row: 2,
          name: "Kaos",
          price: "1",
          variant: "S",
          label: "Ukuran",
        }),
      ],
      { names: [] },
    );
    expect(single.items).toEqual([]);
    expect(single.errors[0].message).toContain("minimal dua varian");
  });

  it("kategori harus sama di semua varian sebuah menu", () => {
    const plan = parseMenuRows(
      [
        row({
          row: 2,
          name: "Kaos",
          category: "Pakaian",
          price: "1",
          variant: "S",
          label: "Ukuran",
        }),
        row({
          row: 3,
          name: "Kaos",
          category: "Baju",
          price: "2",
          variant: "M",
          label: "Ukuran",
        }),
      ],
      { names: [] },
    );
    expect(plan.items).toEqual([]);
    expect(plan.errors).toEqual([
      {
        row: 3,
        name: "Kaos",
        message: "Kategori harus sama di semua baris menu ini.",
      },
    ]);
  });
});
