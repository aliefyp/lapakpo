import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { OwnerPage } from "@/components/owner/owner-page";
import { card, textAction } from "@/components/owner/ui";
import { ListSkeleton } from "@/components/owner/skeleton";
import { formatRupiah } from "@/lib/domain/format";
import {
  debtors,
  monthLabel,
  monthShort,
  monthlyTrend,
  poRowsOfMonth,
  shiftMonth,
  summarizeMonth,
} from "@/lib/domain/keuangan";
import { localToday } from "@/lib/domain/schedule";
import { getFinance, requireOwner } from "@/lib/owner";

export const metadata: Metadata = {
  title: "Keuangan · Lapak PO",
  robots: { index: false },
};

type Props = {
  searchParams: Promise<{ bulan?: string | string[] }>;
};

export default function KeuanganPage({ searchParams }: Props) {
  return (
    <OwnerPage
      title="Keuangan"
      description="Omzet per bulan kirim, per Pre Order, dan pelanggan yang masih harus membayar."
      wide
    >
      <Suspense fallback={<ListSkeleton />}>
        <Report searchParams={searchParams} />
      </Suspense>
    </OwnerPage>
  );
}

async function Report({ searchParams }: Pick<Props, "searchParams">) {
  const [owner, search] = await Promise.all([requireOwner(), searchParams]);
  if (!owner.store) return <p>Toko belum terhubung.</p>;
  const { store } = owner;
  const current = localToday(store.timezone).slice(0, 7);
  const requested =
    typeof search.bulan === "string" && /^\d{4}-\d{2}$/.test(search.bulan)
      ? search.bulan
      : current;
  // Bulan masa depan tidak ada datanya; kembali ke bulan berjalan.
  const month = requested > current ? current : requested;

  const { pos, orders } = await getFinance({
    supabase: owner.supabase,
    store,
  });
  const summary = summarizeMonth(pos, orders, month);
  const trend = monthlyTrend(pos, orders, month, 6);
  const rows = poRowsOfMonth(pos, orders, month);
  const debt = debtors(orders);
  const peak = Math.max(...trend.map((t) => t.omzet), 1);
  const debtTotal = debt.reduce((sum, d) => sum + d.amount, 0);

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="tren-omzet">
        <h2 id="tren-omzet" className="mb-3 text-base font-semibold">
          Omzet 6 bulan terakhir
        </h2>
        <div className={`${card} p-4 sm:p-5`}>
          <ol className="flex h-40 items-end gap-2">
            {trend.map((t) => {
              const active = t.month === month;
              return (
                <li
                  key={t.month}
                  className="flex h-full min-w-0 flex-1 flex-col justify-end gap-1.5"
                >
                  <span className="text-ink-soft truncate text-center text-[0.6875rem] tabular-nums">
                    {t.omzet > 0 ? formatCompact(t.omzet) : ""}
                  </span>
                  <Link
                    href={`/dashboard/keuangan?bulan=${t.month}`}
                    aria-current={active ? "date" : undefined}
                    className={`block w-full rounded-t-md transition-colors ${active ? "bg-ink" : "bg-field hover:bg-gray-50"}`}
                    style={{
                      height: `${Math.max((t.omzet / peak) * 100, t.omzet > 0 ? 4 : 0)}%`,
                    }}
                    title={`${monthLabel(t.month)}: ${formatRupiah(t.omzet)}`}
                  >
                    <span className="sr-only">
                      {monthLabel(t.month)}, {formatRupiah(t.omzet)}, {t.orders}{" "}
                      pesanan, {t.pos} Pre Order
                    </span>
                  </Link>
                  <span
                    className={`text-center text-xs ${active ? "font-semibold" : "text-ink-soft"}`}
                  >
                    {monthShort(t.month)}
                  </span>
                </li>
              );
            })}
          </ol>
          <div
            className="border-rule text-ink-soft mt-3 grid gap-2 border-t pt-3 text-center text-[0.6875rem] tabular-nums"
            style={{
              gridTemplateColumns: `repeat(${trend.length}, minmax(0, 1fr))`,
            }}
          >
            {trend.map((t) => (
              <div key={`info-${t.month}`} className="min-w-0">
                <p className="text-ink font-semibold">{t.orders}</p>
                <p className="truncate">pesanan</p>
                <p className="text-ink mt-1 font-semibold">{t.pos}</p>
                <p className="truncate">PO</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <nav aria-label="Pilih bulan" className="flex items-center gap-2">
        <Link
          href={`/dashboard/keuangan?bulan=${shiftMonth(month, -1)}`}
          className={`${textAction} min-w-11 justify-center`}
          aria-label="Bulan sebelumnya"
        >
          <ChevronLeft aria-hidden className="size-4" />
        </Link>
        <h2 className="min-w-0 flex-1 text-center text-lg font-bold">
          {monthLabel(month)}
          {month === current && (
            <span className="text-ink-soft ml-2 text-sm font-medium">
              bulan ini
            </span>
          )}
        </h2>
        {month < current ? (
          <Link
            href={`/dashboard/keuangan?bulan=${shiftMonth(month, 1)}`}
            className={`${textAction} min-w-11 justify-center`}
            aria-label="Bulan berikutnya"
          >
            <ChevronRight aria-hidden className="size-4" />
          </Link>
        ) : (
          <span className="min-w-11" aria-hidden />
        )}
      </nav>

      <section aria-label="Ringkasan bulan" className="grid grid-cols-3 gap-3">
        <Stat label="Omzet" value={formatRupiah(summary.omzet)} />
        <Stat label="Pesanan" value={String(summary.orders)} />
        <Stat label="Pre Order" value={String(summary.pos)} />
      </section>

      <section aria-labelledby="po-bulan">
        <h2 id="po-bulan" className="mb-3 text-base font-semibold">
          Pre Order bulan ini
        </h2>
        {rows.length === 0 ? (
          <p className={`${card} text-ink-soft p-5 text-sm`}>
            Tidak ada Pre Order dengan tanggal kirim di bulan ini.
          </p>
        ) : (
          <ul className={`${card} divide-rule divide-y overflow-hidden`}>
            {rows.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/dashboard/po/${r.id}`}
                  className="flex items-center gap-4 p-4 transition-colors hover:bg-gray-50"
                >
                  <span className="text-ink-soft w-20 shrink-0 text-[0.8125rem] tabular-nums">
                    {formatDay(r.delivery_date)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {r.title}
                    </span>
                    <span className="text-ink-soft block text-[0.8125rem] tabular-nums">
                      {r.orders} pesanan
                      {r.belumLunas > 0 &&
                        ` · belum lunas ${formatRupiah(r.belumLunas)}`}
                    </span>
                  </span>
                  <span className="text-sm font-semibold tabular-nums">
                    {formatRupiah(r.omzet)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="tagihan">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 id="tagihan" className="text-base font-semibold">
            Belum lunas
          </h2>
          {debt.length > 0 && (
            <p className="text-ink-soft text-sm tabular-nums">
              {debt.length} pelanggan · {formatRupiah(debtTotal)}
            </p>
          )}
        </div>
        {debt.length === 0 ? (
          <p className={`${card} text-ink-soft p-5 text-sm`}>
            Semua pesanan sudah lunas.
          </p>
        ) : (
          <ul className={`${card} divide-rule divide-y overflow-hidden`}>
            {debt.map((d) => (
              <li key={d.key} className="p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="min-w-0 truncate text-sm font-semibold">
                    {d.name}
                    <span className="text-ink-soft ml-2 font-normal tabular-nums">
                      {d.wa}
                    </span>
                  </p>
                  <p className="text-danger shrink-0 text-sm font-semibold tabular-nums">
                    {formatRupiah(d.amount)}
                  </p>
                </div>
                <ul className="text-ink-soft mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[0.8125rem]">
                  {d.orders.map((o) => (
                    <li key={o.id}>
                      <Link
                        href={`/dashboard/pesanan/${o.id}`}
                        className="underline-offset-2 hover:underline"
                      >
                        Pesanan {formatRupiah(o.due)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className={`${card} p-4`}>
      <p className="text-ink-soft text-[0.8125rem]">{label}</p>
      <p className="mt-1 text-lg font-bold tabular-nums">{value}</p>
    </div>
  );
}

function formatDay(date: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

/** 1.250.000 → "1,3 jt"; 450.000 → "450 rb". Untuk label batang tren saja. */
function formatCompact(n: number): string {
  if (n >= 1_000_000)
    return `${(n / 1_000_000).toFixed(1).replace(".", ",")} jt`;
  if (n >= 1_000) return `${Math.round(n / 1_000)} rb`;
  return String(n);
}
