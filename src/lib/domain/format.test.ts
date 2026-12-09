import { describe, expect, it } from "vitest";
import {
  countBadge,
  formatDate,
  formatDateChoices,
  formatDateTime,
  formatDay,
  formatDeadline,
  formatRupiah,
  formatShortDate,
  formatShortDateTime,
} from "./format";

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

  it("lists the delivery dates a customer can choose", () => {
    expect(formatDateChoices(["2026-12-12"])).toBe("Sab, 12 Des");
    expect(formatDateChoices(["2026-12-12", "2026-12-13"])).toBe(
      "Sab, 12 Des / Min, 13 Des",
    );
    expect(
      formatDateChoices([
        "2026-12-12",
        "2026-12-13",
        "2026-12-19",
        "2026-12-20",
      ]),
    ).toBe("Sab, 12 Des – Min, 20 Des (4 pilihan)");
  });

  it("formats a deadline in the store timezone", () => {
    expect(formatDateTime("2026-10-29T13:00:00Z", "Asia/Jakarta")).toBe(
      "Kamis, 29 Okt, 20.00",
    );
  });

  it("formats short dates for chips and banners", () => {
    expect(formatShortDate("2026-10-25")).toBe("Min, 25 Okt");
    expect(formatShortDateTime("2026-10-29T13:00:00Z", "Asia/Jakarta")).toBe(
      "Kam, 29 Okt 20.00",
    );
    expect(formatShortDateTime("2026-10-29T13:00:00Z", "Asia/Jayapura")).toBe(
      "Kam, 29 Okt 22.00",
    );
  });

  it("names nearby days instead of weekdays", () => {
    expect(formatDay("2026-10-26", "2026-10-26")).toBe("Hari ini, 26 Okt");
    expect(formatDay("2026-10-27", "2026-10-26")).toBe("Besok, 27 Okt");
    expect(formatDay("2026-10-25", "2026-10-26")).toBe("Kemarin, 25 Okt");
    expect(formatDay("2026-10-28", "2026-10-26")).toBe("Rabu, 28 Okt");
    expect(
      formatDeadline("2026-10-26T08:43:00Z", "Asia/Jakarta", "2026-10-26"),
    ).toBe("Hari ini, 15.43");
    // 20.00 WIT pada 29 Okt masih 29 Okt di zona toko, walau UTC-nya 11.00.
    expect(
      formatDeadline("2026-10-29T11:00:00Z", "Asia/Jayapura", "2026-10-26"),
    ).toBe("Kamis, 29 Okt, 20.00");
  });

  it("caps the menu badge at 99+", () => {
    expect(countBadge(7)).toBe("7");
    expect(countBadge(99)).toBe("99");
    expect(countBadge(100)).toBe("99+");
  });
});
