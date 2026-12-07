import { formatDay, formatDeadline } from "@/lib/domain/format";
import {
  TIMEZONE_LABEL,
  isPoOpen,
  localToday,
  type PoSchedule,
  type StoreTimezone,
} from "@/lib/domain/schedule";

/**
 * Dua tanggal penting PO sebagai keterangan berlabel, urut waktu: kapan pesanan ditutup, lalu
 * kapan dikirim. Hari dekat disebut "Hari ini"/"Besok" supaya tidak perlu dihitung.
 */
export function PoDates({
  po,
  timezone,
}: {
  /** `delivery_dates` lebih dari satu: tanggal pertama, lalu jumlah pilihan lainnya. */
  po: PoSchedule & { delivery_date: string; delivery_dates?: string[] };
  timezone: string;
}) {
  const today = localToday(timezone);
  const tz = TIMEZONE_LABEL[timezone as StoreTimezone] ?? "WIB";
  const closed = po.status !== "draft" && !isPoOpen(po);
  // Jam dan zona waktu tidak dipisah baris; kalau sempit, patahnya sesudah tanggal.
  const deadline = formatDeadline(po.closes_at, timezone, today);
  const cut = deadline.lastIndexOf(", ");
  const date = deadline.slice(0, cut);
  const time = deadline.slice(cut + 2);
  return (
    <dl className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-x-4 text-sm sm:grid-cols-[13rem_10rem]">
      <div>
        <dt className="text-ink-soft text-xs">
          {closed ? "Tutup" : "Tutup pesanan"}
        </dt>
        <dd className="font-medium tabular-nums">
          {date},{" "}
          <span className="whitespace-nowrap">
            {time} {tz}
          </span>
        </dd>
      </div>
      <div>
        <dt className="text-ink-soft text-xs">Dikirim</dt>
        <dd className="font-medium tabular-nums">
          {formatDay(po.delivery_date, today)}
          {(po.delivery_dates?.length ?? 1) > 1 && (
            <span className="text-ink-soft block text-xs font-normal">
              +{po.delivery_dates!.length - 1} tanggal lain
            </span>
          )}
        </dd>
      </div>
    </dl>
  );
}
