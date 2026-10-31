import { describe, expect, it } from "vitest";
import { draftStoreName, slugError, slugify } from "./store-setup";

describe("draftStoreName", () => {
  it("uses the first name from the Google profile", () => {
    expect(draftStoreName("Siti Aminah")).toBe("Toko Siti");
    expect(draftStoreName("  Budi  ")).toBe("Toko Budi");
  });
  it("falls back when there is no usable name", () => {
    expect(draftStoreName(undefined)).toBe("Toko saya");
    expect(draftStoreName("   ")).toBe("Toko saya");
    expect(draftStoreName(42)).toBe("Toko saya");
  });
});

describe("slugify", () => {
  it("makes a link-safe suggestion from a store name", () => {
    expect(slugify("Dapur Bunda Siti!")).toBe("dapur-bunda-siti");
    expect(slugify("Kue  Ibu & Anak")).toBe("kue-ibu-anak");
    expect(slugify("Café Çoklat")).toBe("cafe-coklat");
  });
  it("trims to 40 characters without a trailing hyphen", () => {
    const slug = slugify(`${"a".repeat(39)} bcd`);
    expect(slug.length).toBeLessThanOrEqual(40);
    expect(slug.endsWith("-")).toBe(false);
  });
  it("returns an empty string when nothing usable remains", () => {
    expect(slugify("!!!")).toBe("");
  });
});

describe("slugError", () => {
  it("accepts a normal slug", () => {
    expect(slugError("dapur-bunda")).toBeNull();
  });
  it("rejects bad shape, short and long slugs", () => {
    expect(slugError("ab")).not.toBeNull();
    expect(slugError("Dapur Bunda")).not.toBeNull();
    expect(slugError("-dapur")).not.toBeNull();
    expect(slugError("a".repeat(41))).not.toBeNull();
  });
  it("rejects slugs that collide with app routes", () => {
    expect(slugError("dashboard")).toMatch(/dipakai sistem/);
    expect(slugError("mulai")).toMatch(/dipakai sistem/);
  });
});
