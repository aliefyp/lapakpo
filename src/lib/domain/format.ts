const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

/** 85000 → "Rp 85.000" */
export function formatRupiah(amount: number): string {
  // Intl memakai spasi tak terputus setelah "Rp"; samakan menjadi spasi biasa untuk teks WA.
  return rupiah.format(amount).replace(/ /g, " ");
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
