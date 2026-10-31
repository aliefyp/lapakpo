import { describe, expect, it } from "vitest";
import {
  cartBreakdown,
  groupMenuItems,
  groupSummary,
  validateGroup,
  variantHint,
  type VariantInfo,
} from "./variants";

const ok = {
  name: "Kaos Polos",
  label: "Ukuran",
  variants: [
    { name: "S", price: "85.000", is_active: true },
    { name: "M", price: "85.000", is_active: true },
  ],
};

describe("validateGroup", () => {
  it("accepts a complete group", () => {
    expect(validateGroup(ok)).toBeNull();
  });

  it("needs a name and a label", () => {
    const errors = validateGroup({ ...ok, name: " ", label: "" });
    expect(errors?.name).toBe("Isi nama menu.");
    expect(errors?.label).toMatch(/dibedakan menurut/);
  });

  it("keeps names short enough to compose", () => {
    expect(validateGroup({ ...ok, name: "x".repeat(51) })?.name).toMatch(
      /maksimal 50/,
    );
    const errors = validateGroup({
      ...ok,
      variants: [ok.variants[0], { ...ok.variants[1], name: "x".repeat(26) }],
    });
    expect(errors?.rows[1]?.name).toMatch(/Maksimal 25/);
  });

  it("needs at least two variants", () => {
    expect(
      validateGroup({ ...ok, variants: [ok.variants[0]] })?.variants,
    ).toMatch(/minimal dua/);
  });

  it("refuses duplicate variant names, ignoring case and spaces", () => {
    const errors = validateGroup({
      ...ok,
      variants: [ok.variants[0], { ...ok.variants[1], name: " s " }],
    });
    expect(errors?.rows[1]?.name).toBe("Nama varian tidak boleh kembar.");
  });

  it("flags empty names and missing prices per row", () => {
    const errors = validateGroup({
      ...ok,
      variants: [
        { name: "", price: "85000", is_active: true },
        { name: "M", price: "", is_active: true },
      ],
    });
    expect(errors?.rows[0]?.name).toBe("Isi nama varian.");
    expect(errors?.rows[1]?.price).toBe("Isi harga.");
  });

  it("needs at least one visible variant", () => {
    const errors = validateGroup({
      ...ok,
      variants: ok.variants.map((v) => ({ ...v, is_active: false })),
    });
    expect(errors?.variants).toMatch(/satu varian harus tampil/);
  });
});

describe("groupSummary", () => {
  it("starts from the cheapest variant", () => {
    expect(
      groupSummary([
        { price: 90000, remaining: 3 },
        { price: 85000, remaining: null },
      ]),
    ).toEqual({ from: 85000, to: 90000, uniform: false, soldOut: false });
  });

  it("shows a plain price when all variants cost the same", () => {
    expect(
      groupSummary([
        { price: 85000, remaining: 1 },
        { price: 85000, remaining: 2 },
      ]).uniform,
    ).toBe(true);
  });

  it("is sold out only when every variant is", () => {
    expect(
      groupSummary([
        { price: 1, remaining: 0 },
        { price: 1, remaining: 2 },
      ]).soldOut,
    ).toBe(false);
    expect(
      groupSummary([
        { price: 1, remaining: 0 },
        { price: 1, remaining: 0 },
      ]).soldOut,
    ).toBe(true);
    // Tanpa batas kuota tidak pernah habis.
    expect(
      groupSummary([
        { price: 1, remaining: 0 },
        { price: 1, remaining: null },
      ]).soldOut,
    ).toBe(false);
  });
});

describe("groupMenuItems", () => {
  const info = (groupId: string, name: string): VariantInfo => ({
    groupId,
    groupName: groupId.toUpperCase(),
    groupDescription: null,
    groupPhotoUrl: null,
    label: "Ukuran",
    name,
  });
  const item = (id: string, variant: VariantInfo | null = null) => ({
    id,
    variant,
  });

  it("keeps plain menus as single rows", () => {
    const entries = groupMenuItems([item("a"), item("b")]);
    expect(entries.map((e) => e.kind)).toEqual(["item", "item"]);
  });

  it("merges variants of one group where the first variant appears", () => {
    const entries = groupMenuItems([
      item("roti"),
      item("kaos-s", info("kaos", "S")),
      item("kue"),
      item("kaos-m", info("kaos", "M")),
      item("jaket-m", info("jaket", "M")),
    ]);
    expect(
      entries.map((e) =>
        e.kind === "item" ? e.item.id : `${e.id}:${e.variants.length}`,
      ),
    ).toEqual(["roti", "kaos:2", "kue", "jaket:1"]);
  });

  it("keeps the variant order of the input", () => {
    const entries = groupMenuItems([
      item("kaos-s", info("kaos", "S")),
      item("kaos-m", info("kaos", "M")),
    ]);
    const group = entries[0];
    expect(group.kind === "group" && group.variants.map((v) => v.id)).toEqual([
      "kaos-s",
      "kaos-m",
    ]);
  });
});

describe("variantHint", () => {
  it("says nothing for a sold-out variant, which already shows Habis", () => {
    expect(variantHint({ remaining: 0, inCart: 0, qty: 0 })).toBeNull();
  });

  it("explains why the plus stops at the remaining quota", () => {
    expect(variantHint({ remaining: 2, inCart: 0, qty: 2 })).toEqual({
      text: "Batas sisa tercapai",
      limit: true,
    });
    expect(variantHint({ remaining: 2, inCart: 1, qty: 1 })).toEqual({
      text: "Batas sisa tercapai, 1 sudah di keranjang",
      limit: true,
    });
  });

  it("explains when the whole remainder is already in the cart", () => {
    expect(variantHint({ remaining: 2, inCart: 2, qty: 0 })).toEqual({
      text: "Semua sisa (2) sudah ada di keranjang Anda",
      limit: true,
    });
  });

  it("only reports the cart when there is still room", () => {
    expect(variantHint({ remaining: 5, inCart: 2, qty: 0 })).toEqual({
      text: "2 sudah di keranjang",
      limit: false,
    });
    expect(variantHint({ remaining: null, inCart: 0, qty: 3 })).toBeNull();
    expect(variantHint({ remaining: null, inCart: 1, qty: 0 })).toEqual({
      text: "1 sudah di keranjang",
      limit: false,
    });
  });
});

describe("cartBreakdown", () => {
  it("lists only variants that are in the cart", () => {
    expect(
      cartBreakdown([
        { name: "S", qty: 1 },
        { name: "M", qty: 0 },
        { name: "L", qty: 2 },
      ]),
    ).toBe("S 1, L 2");
    expect(cartBreakdown([{ name: "S", qty: 0 }])).toBe("");
  });
});
