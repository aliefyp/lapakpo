// Aturan jadwal PO. Harus sama dengan validasi di fungsi SQL create_order.

export type StoreTimezone = "Asia/Jakarta" | "Asia/Makassar" | "Asia/Jayapura";

export const TIMEZONE_LABEL: Record<StoreTimezone, string> = {
  "Asia/Jakarta": "WIB",
  "Asia/Makassar": "WITA",
  "Asia/Jayapura": "WIT",
};

export type PoSchedule = {
  status: "draft" | "open" | "closed";
  closes_at: string;
  date_mode: "fixed" | "range";
  fixed_date: string | null;
  range_start: string | null;
  range_end: string | null;
  min_lead_days: number;
  blocked_dates: string[];
};

/** Tanggal hari ini (YYYY-MM-DD) di zona waktu toko. */
export function localToday(timezone: string, now: Date = new Date()): string {
  // en-CA memformat tanggal sebagai YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Tambah n hari ke tanggal YYYY-MM-DD. */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function isPoOpen(
  po: Pick<PoSchedule, "status" | "closes_at">,
  now: Date = new Date(),
): boolean {
  return (
    po.status === "open" && now.getTime() < new Date(po.closes_at).getTime()
  );
}

/** Apakah tanggal kirim ini boleh dipilih pemesan (tanpa memeriksa kuota). */
export function isDateOrderable(
  po: PoSchedule,
  date: string,
  timezone: string,
  now: Date = new Date(),
): boolean {
  if (po.date_mode === "fixed") return date === po.fixed_date;
  if (!po.range_start || !po.range_end) return false;
  const earliest = addDays(localToday(timezone, now), po.min_lead_days);
  return (
    date >= po.range_start &&
    date <= po.range_end &&
    date >= earliest &&
    !po.blocked_dates.includes(date)
  );
}

/** Semua tanggal kirim yang bisa dipilih untuk PO ini, urut naik. */
export function orderableDates(
  po: PoSchedule,
  timezone: string,
  now: Date = new Date(),
): string[] {
  if (po.date_mode === "fixed") return po.fixed_date ? [po.fixed_date] : [];
  if (!po.range_start || !po.range_end) return [];
  const dates: string[] = [];
  for (let d = po.range_start; d <= po.range_end; d = addDays(d, 1)) {
    if (isDateOrderable(po, d, timezone, now)) dates.push(d);
  }
  return dates;
}

const UTC_OFFSET_HOURS: Record<StoreTimezone, number> = {
  "Asia/Jakarta": 7,
  "Asia/Makassar": 8,
  "Asia/Jayapura": 9,
};

function offsetOf(timezone: string) {
  return UTC_OFFSET_HOURS[timezone as StoreTimezone] ?? 7;
}

/** Nilai input datetime-local ("2026-10-29T20:00") di zona toko → ISO UTC. Indonesia tanpa DST. */
export function localDateTimeToUtc(
  local: string,
  timezone: string,
): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!match) return null;
  const [, y, mo, d, h, mi] = match.map(Number);
  return new Date(
    Date.UTC(y, mo - 1, d, h - offsetOf(timezone), mi),
  ).toISOString();
}

/** ISO UTC → nilai input datetime-local di zona toko. */
export function utcToLocalDateTime(iso: string, timezone: string): string {
  const shifted = new Date(
    new Date(iso).getTime() + offsetOf(timezone) * 3600_000,
  );
  return shifted.toISOString().slice(0, 16);
}
