import { describe, expect, it } from "vitest";
import { crc16, dynamicQris, parseQris, qrisAmount, validAmount } from "./qris";

const tlv = (tag: string, value: string) =>
  `${tag}${String(value.length).padStart(2, "0")}${value}`;

/** QRIS statis contoh: bentuknya mengikuti QRIS toko asli, isinya karangan. */
const base = (() => {
  const body =
    tlv("00", "01") +
    tlv("01", "11") +
    tlv("26", tlv("00", "ID.CO.QRIS.WWW") + tlv("01", "936009150000000010")) +
    tlv("51", tlv("00", "ID.CO.QRIS.WWW") + tlv("02", "ID1020000000010")) +
    tlv("52", "5411") +
    tlv("53", "360") +
    tlv("58", "ID") +
    tlv("59", "MAMAYU KUE") +
    tlv("60", "SURAKARTA") +
    tlv("61", "57133") +
    tlv("62", tlv("07", "A01")) +
    "6304";
  return body + crc16(body);
})();

describe("crc16", () => {
  it("matches the CCITT-FALSE check value", () => {
    expect(crc16("123456789")).toBe("29B1");
  });
});

describe("parseQris", () => {
  it("accepts a valid static QRIS and reads the merchant", () => {
    expect(parseQris(base)).toEqual({
      kind: "static",
      merchant: "MAMAYU KUE",
      nmid: "ID1020000000010",
    });
  });

  it("rejects a broken checksum and text that is not QRIS", () => {
    expect(parseQris(base.slice(0, -1) + "0")).toBeNull();
    expect(parseQris("https://example.com/menu")).toBeNull();
    expect(parseQris("")).toBeNull();
  });
});

describe("dynamicQris", () => {
  it("fills the amount, flips to dynamic and keeps a valid checksum", () => {
    const dynamic = dynamicQris(base, 160000)!;
    expect(dynamic).toContain(tlv("01", "12"));
    expect(dynamic).toContain(tlv("54", "160000"));
    expect(qrisAmount(dynamic)).toBe(160000);
    expect(parseQris(dynamic)).toEqual({
      kind: "dynamic",
      merchant: "MAMAYU KUE",
      nmid: "ID1020000000010",
    });
    // Tag 54 ada setelah mata uang (53) dan sebelum negara (58).
    expect(dynamic.indexOf(tlv("53", "360"))).toBeLessThan(
      dynamic.indexOf(tlv("54", "160000")),
    );
    expect(dynamic.indexOf(tlv("54", "160000"))).toBeLessThan(
      dynamic.indexOf(tlv("58", "ID")),
    );
  });

  it("keeps every other tag untouched", () => {
    const dynamic = dynamicQris(base, 5000)!;
    for (const kept of [
      tlv("26", tlv("00", "ID.CO.QRIS.WWW") + tlv("01", "936009150000000010")),
      tlv("59", "MAMAYU KUE"),
      tlv("62", tlv("07", "A01")),
    ])
      expect(dynamic).toContain(kept);
  });

  it("replaces an existing amount instead of adding a second one", () => {
    const second = dynamicQris(dynamicQris(base, 100000)!, 85000)!;
    expect(qrisAmount(second)).toBe(85000);
    expect(second.split(tlv("54", "85000"))).toHaveLength(2);
    expect(second).not.toContain(tlv("54", "100000"));
  });

  it("refuses bad amounts and bad QRIS", () => {
    expect(dynamicQris(base, 0)).toBeNull();
    expect(dynamicQris(base, 1500.5)).toBeNull();
    expect(dynamicQris("bukan qris", 1000)).toBeNull();
    expect(validAmount(-1)).toBe(false);
  });
});
