const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

/** 85000 → "Rp 85.000" */
export function formatRupiah(amount: number): string {
  // Intl memakai spasi tak terputus setelah "Rp"; samakan menjadi spasi biasa untuk teks WA.
  return rupiah.format(amount).replace(/\u00a0/g, " ");
}

/** "2026-10-25" → "Minggu, 25 Okt 2026" */
export function formatDate(
  date: string,
  opts: { year?: boolean; weekday?: boolean } = {},
): string {
  const { year = true, weekday = true } = opts;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "UTC",
    weekday: weekday ? "long" : undefined,
    day: "numeric",
    month: "short",
    year: year ? "numeric" : undefined,
  }).format(new Date(`${date}T00:00:00Z`));
}

/** Waktu batas tutup di zona waktu toko, mis. "Kamis, 23 Okt, 20.00". */
export function formatDateTime(iso: string, timezone: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: timezone,
    weekday: "long",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

/** "2026-10-25" → "Min, 25 Okt" untuk chip dan pita PO. */
export function formatShortDate(date: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date(`${date}T00:00:00Z`));
}

/** Bagian tanggal untuk kotak pilihan: { weekday: "Rab", day: "9", month: "Des" }. */
export function dateParts(date: string): {
  weekday: string;
  day: string;
  month: string;
} {
  const parts = new Intl.DateTimeFormat("id-ID", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).formatToParts(new Date(`${date}T00:00:00Z`));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return { weekday: get("weekday"), day: get("day"), month: get("month") };
}

/**
 * Pilihan tanggal antar/ambil PO: "Min, 25 Okt", "Sab, 13 Des / Min, 14 Des", atau untuk lebih
 * dari tiga tanggal "Sab, 13 Des – Sab, 20 Des (4 pilihan)".
 */
export function formatDateChoices(dates: string[]): string {
  if (dates.length <= 3) return dates.map(formatShortDate).join(" / ");
  return `${formatShortDate(dates[0])} – ${formatShortDate(dates[dates.length - 1])} (${dates.length} pilihan)`;
}

/** Waktu ISO → "9 Nov 2026" menurut zona waktu toko; untuk tanggal pesan di daftar pelanggan. */
export function formatOrderDate(iso: string, timezone: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: timezone,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

/** Batas tutup ringkas di zona waktu toko, mis. "Kam, 29 Okt 20.00". */
export function formatShortDateTime(iso: string, timezone: string): string {
  const parts = new Intl.DateTimeFormat("id-ID", {
    timeZone: timezone,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("weekday")}, ${get("day")} ${get("month")} ${get("hour")}.${get("minute")}`;
}

const RELATIVE: Record<string, string> = {
  "-1": "Kemarin",
  "0": "Hari ini",
  "1": "Besok",
};

function relativeDay(date: string, today: string): string | undefined {
  const days = Math.round(
    (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) /
      864e5,
  );
  return RELATIVE[String(days)];
}

/** Tanggal untuk dibaca sekilas: "Hari ini, 26 Okt", "Besok, 27 Okt", atau "Rabu, 28 Okt". */
export function formatDay(date: string, today: string): string {
  const relative = relativeDay(date, today);
  return relative
    ? `${relative}, ${formatDate(date, { year: false, weekday: false })}`
    : formatDate(date, { year: false });
}

/** Batas waktu untuk dibaca sekilas: "Hari ini, 15.43", "Besok, 20.00", atau "Kamis, 29 Okt, 20.00". */
export function formatDeadline(
  iso: string,
  timezone: string,
  today: string,
): string {
  const parts = new Intl.DateTimeFormat("id-ID", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  // en-CA memformat tanggal sebagai YYYY-MM-DD.
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(
    new Date(iso),
  );
  const relative = relativeDay(date, today);
  const time = `${get("hour")}.${get("minute")}`;
  return relative
    ? `${relative}, ${time}`
    : `${formatDate(date, { year: false })}, ${time}`;
}

/** Angka pada penanda menu: 7 → "7", 120 → "99+". */
export function countBadge(count: number): string {
  return count > 99 ? "99+" : String(count);
}
