import { describe, expect, it } from "vitest";
import { formatDate, formatDateTime, formatRupiah } from "./format";

describe("format", () => {
  it("formats rupiah without decimals", () => {
    expect(formatRupiah(85000)).toBe("Rp 85.000");
    expect(formatRupiah(0)).toBe("Rp 0");
  });

  it("formats dates in Indonesian", () => {
    expect(formatDate("2026-10-25")).toBe("Minggu, 25 Okt 2026");
    expect(formatDate("2026-10-25", { year: false, weekday: false })).toBe(
      "25 Okt",
    );
  });

  it("formats a deadline in the store timezone", () => {
    expect(formatDateTime("2026-10-29T13:00:00Z", "Asia/Jakarta")).toBe(
      "Kamis, 29 Okt, 20.00",
    );
  });
});
