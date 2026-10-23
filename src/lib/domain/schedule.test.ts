import { describe, expect, it } from "vitest";
import {
  addDays,
  isDateOrderable,
  isPoOpen,
  localDateTimeToUtc,
  localToday,
  orderableDates,
  utcToLocalDateTime,
  type PoSchedule,
} from "./schedule";

// 23 Okt 2026 18:30 UTC = 24 Okt 01:30 WIB = 24 Okt 02:30 WITA = 24 Okt 03:30 WIT
const NOW = new Date("2026-10-23T18:30:00Z");

const range: PoSchedule = {
  status: "open",
  closes_at: "2026-11-01T13:00:00Z",
  date_mode: "range",
  fixed_date: null,
  range_start: "2026-10-24",
  range_end: "2026-10-30",
  min_lead_days: 1,
  blocked_dates: ["2026-10-27"],
};

describe("localToday", () => {
  it("uses the store timezone", () => {
    expect(localToday("Asia/Jakarta", NOW)).toBe("2026-10-24");
    expect(localToday("UTC", NOW)).toBe("2026-10-23");
  });
});

describe("addDays", () => {
  it("crosses month and year boundaries", () => {
    expect(addDays("2026-10-31", 1)).toBe("2026-11-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("isPoOpen", () => {
  it("requires open status and a future close time", () => {
    expect(isPoOpen(range, NOW)).toBe(true);
    expect(isPoOpen({ ...range, status: "closed" }, NOW)).toBe(false);
    expect(isPoOpen({ ...range, status: "draft" }, NOW)).toBe(false);
    expect(isPoOpen({ ...range, closes_at: "2026-10-23T18:30:00Z" }, NOW)).toBe(
      false,
    );
  });
});

describe("orderableDates", () => {
  it("applies lead days, range bounds and blocked dates", () => {
    // Hari ini 24 Okt WIB, H-1 → mulai 25 Okt; 27 Okt ditutup.
    expect(orderableDates(range, "Asia/Jakarta", NOW)).toEqual([
      "2026-10-25",
      "2026-10-26",
      "2026-10-28",
      "2026-10-29",
      "2026-10-30",
    ]);
  });

  it("allows same-day orders when lead days is zero", () => {
    expect(
      orderableDates({ ...range, min_lead_days: 0 }, "Asia/Jakarta", NOW)[0],
    ).toBe("2026-10-24");
  });

  it("returns the single date of a fixed PO", () => {
    const fixed: PoSchedule = {
      ...range,
      date_mode: "fixed",
      fixed_date: "2026-10-31",
    };
    expect(orderableDates(fixed, "Asia/Jakarta", NOW)).toEqual(["2026-10-31"]);
    expect(isDateOrderable(fixed, "2026-10-30", "Asia/Jakarta", NOW)).toBe(
      false,
    );
  });
});

describe("store-local date-times", () => {
  it("converts datetime-local values to UTC and back", () => {
    expect(localDateTimeToUtc("2026-10-29T20:00", "Asia/Jakarta")).toBe(
      "2026-10-29T13:00:00.000Z",
    );
    expect(localDateTimeToUtc("2026-10-30T02:00", "Asia/Jayapura")).toBe(
      "2026-10-29T17:00:00.000Z",
    );
    expect(localDateTimeToUtc("bukan tanggal", "Asia/Jakarta")).toBeNull();
    expect(utcToLocalDateTime("2026-10-29T13:00:00Z", "Asia/Jakarta")).toBe(
      "2026-10-29T20:00",
    );
    expect(utcToLocalDateTime("2026-10-29T13:00:00Z", "Asia/Makassar")).toBe(
      "2026-10-29T21:00",
    );
  });
});
