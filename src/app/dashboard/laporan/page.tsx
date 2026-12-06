import { Suspense } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import type { Metadata } from "next";
import { ChevronLeft, ChevronRight, MessageCircle } from "lucide-react";
import { OwnerPage } from "@/components/owner/owner-page";
import { Pill, card, textAction } from "@/components/owner/ui";
import { ListSkeleton } from "@/components/owner/skeleton";
import { FinanceTrend } from "@/components/owner/finance-trend";
import { formatRupiah, formatShortDate } from "@/lib/domain/format";
import {
  debtors,
  monthLabel,
  monthShort,
  shiftMonth,
} from "@/lib/domain/keuangan";
import {
  MARGIN_THIN,
  RANGES,
  addonReport,
  change,
  chartEnd,
  lapsedCustomers,
  loyalCustomers,
  menuReport,
  poRows,
  rangeMonths,
  summarize,
  trend,
  type MenuFlag,
  type Range,
  type Summary,
} from "@/lib/domain/laporan";
import { isPoOpen, localToday } from "@/lib/domain/schedule";
import { displayWa, waLink } from "@/lib/domain/whatsapp";
import { getReport, requireOwner } from "@/lib/owner";

export const metadata: Metadata = {
  title: "Laporan · Lapak PO",
  robots: { index: false },
};

const TABS = [
  { key: "ringkasan", label: "Ringkasan" },
  { key: "menu", label: "Menu" },
  { key: "pelanggan", label: "Pelanggan" },
] as const;
type Tab = (typeof TABS)[number]["key"];

type Props = {
  searchParams: Promise<{
    bulan?: string | string[];
    rentang?: string | string[];
    tab?: string | string[];
  }>;
};

export default function LaporanPage({ searchParams }: Props) {
  return (
    <OwnerPage
      title="Laporan"
      description="Penjualan, menu, dan pelanggan per bulan kirim, untuk memutuskan PO berikutnya."
      wide
    >
      <Suspense fallback={<ListSkeleton />}>
        <Report searchParams={searchParams} />
      </Suspense>
    </OwnerPage>
  );
}

type View = { end: string; span: Range; tab: Tab };

/** Alamat halaman dengan tampilan tertentu; nilai bawaan tidak ditulis supaya URL pendek. */
function viewHref({ end, span, tab }: View): string {
  const q = new URLSearchParams({ bulan: end });
  if (span !== 1) q.set("rentang", String(span));
  if (tab !== "ringkasan") q.set("tab", tab);
  return `/dashboard/laporan?${q}`;
}

function rangeLabel(end: string, span: number): string {
  if (span === 1) return monthLabel(end);
  const start = shiftMonth(end, -(span - 1));
  return start.slice(0, 4) === end.slice(0, 4)
    ? `${monthShort(start)} – ${monthLabel(end)}`
    : `${monthLabel(start)} – ${monthLabel(end)}`;
}

async function Report({ searchParams }: Pick<Props, "searchParams">) {
  const [owner, search, h] = await Promise.all([
    requireOwner(),
    searchParams,
    headers(),
  ]);
  if (!owner.store) return <p>Toko belum terhubung.</p>;
  const { store } = owner;
  const storeUrl = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}/${store.slug}`;

  const current = localToday(store.timezone).slice(0, 7);
  const asked =
    typeof search.bulan === "string" && /^\d{4}-\d{2}$/.test(search.bulan)
      ? search.bulan
      : current;
  // Bulan masa depan tidak ada datanya; kembali ke bulan berjalan.
  const end = asked > current ? current : asked;
  const span = (RANGES as readonly number[]).includes(Number(search.rentang))
    ? (Number(search.rentang) as Range)
    : 1;
  const tab: Tab = TABS.some((t) => t.key === search.tab)
    ? (search.tab as Tab)
    : "ringkasan";
  const view: View = { end, span, tab };

  const months = rangeMonths(end, span);
  const previous = rangeMonths(shiftMonth(end, -span), span);
  const count = span === 12 ? 12 : 6;
  const chartLast = chartEnd(end, span, current, count);
  const chartFirst = shiftMonth(chartLast, -(count - 1));
  const since = `${chartFirst < previous[0] ? chartFirst : previous[0]}-01`;

  const data = await getReport({
    supabase: owner.supabase,
    store,
    since,
    history: tab === "pelanggan",
  });

  return (
    <div className="flex flex-col gap-6">
      <nav
        aria-label="Bagian laporan"
        className="border-line flex gap-1 border-b"
      >
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={viewHref({ ...view, tab: t.key })}
            aria-current={t.key === tab ? "page" : undefined}
            className={`-mb-px inline-flex h-11 items-center border-b-2 px-3 text-sm font-semibold transition-colors ${
              t.key === tab
                ? "border-ink text-ink"
                : "text-ink-soft hover:text-ink border-transparent"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      <PeriodControls view={view} current={current} />

      {tab === "ringkasan" && (
        <Overview
          view={view}
          data={data}
          months={months}
          previous={previous}
          chartLast={chartLast}
          count={count}
        />
      )}
      {tab === "menu" && (
        <MenuTab view={view} data={data} months={months} previous={previous} />
      )}
      {tab === "pelanggan" && (
        <CustomerTab
          view={view}
          data={data}
          months={months}
          storeName={store.name}
          storeUrl={storeUrl}
        />
      )}
    </div>
  );
}

type ReportData = Awaited<ReturnType<typeof getReport>>;

function PeriodControls({ view, current }: { view: View; current: string }) {
  const { end, span } = view;
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div
        role="group"
        aria-label="Rentang waktu"
        className="bg-field inline-flex w-fit rounded-full p-1"
      >
        {RANGES.map((r) => (
          <Link
            key={r}
            href={viewHref({ ...view, span: r })}
            aria-current={r === span ? "true" : undefined}
            className={`inline-flex h-9 items-center rounded-full px-3.5 text-sm font-semibold transition-colors ${
              r === span ? "bg-ground text-ink" : "text-ink-soft hover:text-ink"
            }`}
          >
            {r} bulan
          </Link>
        ))}
      </div>
      <nav aria-label="Pilih periode" className="flex items-center gap-1">
        <Link
          href={viewHref({ ...view, end: shiftMonth(end, -span) })}
          className={`${textAction} min-w-11 justify-center`}
          aria-label="Periode sebelumnya"
        >
          <ChevronLeft aria-hidden className="size-4" />
        </Link>
        <h2 className="min-w-0 flex-1 text-center text-base font-bold sm:min-w-48">
          {rangeLabel(end, span)}
        </h2>
        {end < current ? (
          <Link
            href={viewHref({
              ...view,
              end:
                shiftMonth(end, span) > current
                  ? current
                  : shiftMonth(end, span),
            })}
            className={`${textAction} min-w-11 justify-center`}
            aria-label="Periode berikutnya"
          >
            <ChevronRight aria-hidden className="size-4" />
          </Link>
        ) : (
          <span className="min-w-11" aria-hidden />
        )}
      </nav>
    </div>
  );
}

function Delta({ now, before }: { now: number; before: number }) {
  const c = change(now, before);
  if (c === null) return null;
  const pct = Math.round(c * 100);
  if (pct === 0)
    return (
      <span className="text-ink-soft text-xs">sama seperti sebelumnya</span>
    );
  const up = pct > 0;
  return (
    <span
      className={`text-xs font-semibold tabular-nums ${up ? "text-pill-positive-ink" : "text-danger"}`}
    >
      <span aria-hidden>{up ? "▲" : "▼"} </span>
      <span className="sr-only">{up ? "naik" : "turun"} </span>
      {Math.abs(pct)}%<span className="sr-only"> dari periode sebelumnya</span>
    </span>
  );
}

function Stat({
  label,
  value,
  children,
}: {
  label: string;
  value: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={`${card} flex flex-col gap-1 p-4`}>
      <p className="text-ink-soft text-[0.8125rem]">{label}</p>
      <p className="text-lg font-bold tabular-nums">{value}</p>
      {children}
    </div>
  );
}

function ProfitStat({ now, before }: { now: Summary; before: Summary }) {
  if (now.noCost)
    return (
      <Stat label="Laba kotor" value="–">
        <Link
          href="/dashboard/menu"
          className="text-ink text-xs font-semibold underline underline-offset-2"
        >
          Isi HPP di Menu
        </Link>
      </Stat>
    );
  return (
    <Stat label="Laba kotor" value={formatRupiah(now.profit)}>
      <span className="text-ink-soft text-xs tabular-nums">
        {now.margin !== null && `Margin ${Math.round(now.margin * 100)}%`}
      </span>
      {!before.noCost && <Delta now={now.profit} before={before.profit} />}
      {!now.complete && (
        <span className="text-ink-soft text-xs">
          Perkiraan: HPP {now.missing.join(", ")} belum diisi.
        </span>
      )}
    </Stat>
  );
}

function Overview({
  view,
  data,
  months,
  previous,
  chartLast,
  count,
}: {
  view: View;
  data: ReportData;
  months: string[];
  previous: string[];
  chartLast: string;
  count: number;
}) {
  const { pos, orders, costs } = data;
  const now = summarize(pos, orders, costs, months);
  const before = summarize(pos, orders, costs, previous);
  const inRange = new Set(months);
  const points = trend(pos, orders, costs, chartLast, count).map((t) => ({
    month: t.month,
    short: monthShort(t.month),
    label: monthLabel(t.month),
    href: viewHref({ ...view, end: t.month, span: 1 }),
    active: inRange.has(t.month),
    omzet: t.omzet,
    profit: t.profit,
    orders: t.orders,
    pos: t.pos,
  }));
  const rows = poRows(pos, orders, costs, months);
  const debt = debtors(data.unpaid);
  const debtTotal = debt.reduce((sum, d) => sum + d.amount, 0);
  const label = rangeLabel(view.end, view.span);

  return (
    <>
      <section aria-label="Ringkasan periode">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <Stat label="Omzet" value={formatRupiah(now.omzet)}>
            <Delta now={now.omzet} before={before.omzet} />
          </Stat>
          <ProfitStat now={now} before={before} />
          <Stat label="Pesanan" value={String(now.orders)}>
            <Delta now={now.orders} before={before.orders} />
          </Stat>
          <Stat label="Rata-rata pesanan" value={formatRupiah(now.average)}>
            <Delta now={now.average} before={before.average} />
          </Stat>
          <Stat label="Pelanggan" value={String(now.customers)}>
            <Delta now={now.customers} before={before.customers} />
          </Stat>
        </div>
        <p className="text-ink-soft mt-2 text-xs">
          Dibandingkan dengan{" "}
          {rangeLabel(previous[previous.length - 1], view.span)}. Pesanan batal
          tidak dihitung.
        </p>
      </section>

      <section aria-labelledby="tren">
        <h2 id="tren" className="mb-3 text-base font-semibold">
          Tren {count} bulan
        </h2>
        <div className={`${card} p-4 sm:p-5`}>
          <FinanceTrend points={points} />
        </div>
      </section>

      <section aria-labelledby="po-periode">
        <h2 id="po-periode" className="mb-3 text-base font-semibold">
          Pre Order dikirim {label}
        </h2>
        {rows.length === 0 ? (
          <p className={`${card} text-ink-soft p-5 text-sm`}>
            Tidak ada Pre Order yang dikirim di {label}.
          </p>
        ) : (
          <div className={`${card} overflow-hidden`}>
            <table className="hidden w-full text-sm md:table">
              <thead className="text-ink-soft border-rule border-b text-left text-xs">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Kirim
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Pre Order
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Pesanan
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Omzet
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Laba
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Belum lunas
                  </th>
                </tr>
              </thead>
              <tbody className="divide-rule divide-y tabular-nums">
                {rows.map((r) => (
                  <tr
                    key={r.id}
                    className="relative transition-colors hover:bg-gray-50"
                  >
                    <td className="text-ink-soft px-4 py-3 whitespace-nowrap">
                      {formatShortDate(r.delivery_date)}
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {/* Seluruh baris bisa diklik lewat tautan ini. */}
                      <Link
                        href={`/dashboard/po/${r.id}`}
                        className="focus-visible:after:outline-ink after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-[-2px]"
                      >
                        {r.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-right">{r.orders}</td>
                    <td className="px-4 py-3 text-right font-semibold">
                      {formatRupiah(r.omzet)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {r.profit === null ? (
                        <span className="text-ink-soft">–</span>
                      ) : (
                        formatRupiah(r.profit)
                      )}
                    </td>
                    <td
                      className={`px-4 py-3 text-right ${r.unpaid > 0 ? "text-danger" : "text-ink-soft"}`}
                    >
                      {r.unpaid > 0 ? formatRupiah(r.unpaid) : "–"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="divide-rule divide-y md:hidden">
              {rows.map((r) => (
                <li key={r.id}>
                  <Link
                    href={`/dashboard/po/${r.id}`}
                    className="block p-4 transition-colors hover:bg-gray-50"
                  >
                    <p className="text-sm font-semibold">{r.title}</p>
                    <p className="text-ink-soft text-[0.8125rem]">
                      Kirim {formatShortDate(r.delivery_date)}
                    </p>
                    <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm tabular-nums">
                      <Figure label="Pesanan">{r.orders}</Figure>
                      <Figure label="Omzet">{formatRupiah(r.omzet)}</Figure>
                      <Figure label="Laba">
                        {r.profit === null ? "–" : formatRupiah(r.profit)}
                      </Figure>
                      <Figure label="Belum lunas">
                        <span
                          className={
                            r.unpaid > 0 ? "text-danger" : "text-ink-soft"
                          }
                        >
                          {r.unpaid > 0 ? formatRupiah(r.unpaid) : "–"}
                        </span>
                      </Figure>
                    </dl>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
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
                      {displayWa(d.wa)}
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
                        #{o.code} · {formatRupiah(o.due)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

const FLAG: Record<
  MenuFlag,
  { label: string; tone: "positive" | "warning" | "negative" }
> = {
  laris: { label: "Laris", tone: "positive" },
  "margin-tipis": { label: "Margin tipis", tone: "warning" },
  "kurang-laku": { label: "Kurang laku", tone: "negative" },
};

function MenuTab({
  view,
  data,
  months,
  previous,
}: {
  view: View;
  data: ReportData;
  months: string[];
  previous: string[];
}) {
  const { pos, orders, poItems, costs } = data;
  const rows = menuReport(pos, orders, poItems, costs, months, previous);
  const addons = addonReport(pos, orders, months);
  const label = rangeLabel(view.end, view.span);
  const pct = (n: number) => `${Math.round(n * 100)}%`;

  return (
    <>
      <section aria-labelledby="menu-terlaris">
        <h2 id="menu-terlaris" className="text-base font-semibold">
          Menu terlaris
        </h2>
        <p className="text-ink-soft mt-1 mb-3 text-xs">
          Laris: kuota terjual minimal 90%. Margin tipis: laba di bawah{" "}
          {pct(MARGIN_THIN)} dari harga. Kurang laku: kuota terjual di bawah
          50%. Kuota hanya dihitung dari Pre Order yang memberi kuota.
        </p>
        {rows.length === 0 ? (
          <p className={`${card} text-ink-soft p-5 text-sm`}>
            Belum ada pesanan di {label}.
          </p>
        ) : (
          <div className={`${card} overflow-hidden`}>
            <table className="hidden w-full text-sm md:table">
              <thead className="text-ink-soft border-rule border-b text-left text-xs">
                <tr>
                  <th scope="col" className="w-10 py-3 pl-4 font-medium">
                    <span className="sr-only">Peringkat</span>
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Menu
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Terjual
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Omzet
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Laba
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Margin
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Kuota terjual
                  </th>
                </tr>
              </thead>
              <tbody className="divide-rule divide-y tabular-nums">
                {rows.map((r, i) => (
                  <tr key={r.name}>
                    <td className="text-ink-soft py-3 pl-4 align-top">
                      {i + 1}
                    </td>
                    <td className="px-4 py-3 align-top">
                      <p className="font-semibold">{r.name}</p>
                      {r.flags.length > 0 && (
                        <p className="mt-1 flex flex-wrap gap-1">
                          {r.flags.map((f) => (
                            <Pill key={f} tone={FLAG[f].tone}>
                              {FLAG[f].label}
                            </Pill>
                          ))}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right align-top">
                      <p className="font-semibold">{r.qty}</p>
                      <Delta now={r.qty} before={r.previousQty} />
                    </td>
                    <td className="px-4 py-3 text-right align-top">
                      {formatRupiah(r.revenue)}
                    </td>
                    <td className="px-4 py-3 text-right align-top">
                      {r.profit === null ? (
                        <span className="text-ink-soft">–</span>
                      ) : (
                        formatRupiah(r.profit)
                      )}
                    </td>
                    <td
                      className={`px-4 py-3 text-right align-top ${r.flags.includes("margin-tipis") ? "text-pill-warning-ink font-semibold" : ""}`}
                    >
                      {r.margin === null ? (
                        <span className="text-ink-soft">–</span>
                      ) : (
                        pct(r.margin)
                      )}
                    </td>
                    <td className="px-4 py-3 align-top">
                      <Meter value={r.sellThrough} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ol className="divide-rule divide-y md:hidden">
              {rows.map((r, i) => (
                <li key={r.name} className="p-4">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-ink-soft text-sm tabular-nums">
                      {i + 1}.
                    </span>
                    <span className="text-sm font-semibold">{r.name}</span>
                    {r.flags.map((f) => (
                      <Pill key={f} tone={FLAG[f].tone}>
                        {FLAG[f].label}
                      </Pill>
                    ))}
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm tabular-nums">
                    <Figure label="Terjual">
                      {r.qty} porsi <Delta now={r.qty} before={r.previousQty} />
                    </Figure>
                    <Figure label="Omzet">{formatRupiah(r.revenue)}</Figure>
                    <Figure label="Laba">
                      {r.profit === null ? "–" : formatRupiah(r.profit)}
                      {r.margin !== null && (
                        <span className="text-ink-soft">
                          {" "}
                          · {pct(r.margin)}
                        </span>
                      )}
                    </Figure>
                    <Figure label="Kuota terjual">
                      <Meter value={r.sellThrough} />
                    </Figure>
                  </dl>
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>

      {addons.length > 0 && (
        <section aria-labelledby="addon">
          <h2 id="addon" className="mb-3 text-base font-semibold">
            Add-on
          </h2>
          <ul className={`${card} divide-rule divide-y overflow-hidden`}>
            {addons.map((a) => (
              <li
                key={a.name}
                className="flex items-baseline justify-between gap-3 p-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{a.name}</p>
                  <p className="text-ink-soft text-[0.8125rem]">
                    Dipilih di {pct(a.share)} porsi {a.menu}
                  </p>
                </div>
                <p className="shrink-0 text-sm font-semibold tabular-nums">
                  {a.qty} porsi
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function CustomerTab({
  view,
  data,
  months,
  storeName,
  storeUrl,
}: {
  view: View;
  data: ReportData;
  months: string[];
  storeName: string;
  storeUrl: string;
}) {
  const loyal = loyalCustomers(data.pos, data.orders, months);
  const lapsed = data.history
    ? lapsedCustomers(data.history.pos, data.history.orders, (po) =>
        isPoOpen(po),
      )
    : [];
  const label = rangeLabel(view.end, view.span);

  return (
    <>
      <section aria-labelledby="terloyal">
        <h2 id="terloyal" className="text-base font-semibold">
          Pelanggan terloyal
        </h2>
        <p className="text-ink-soft mt-1 mb-3 text-xs">
          Belanja terbesar di {label}.
        </p>
        {loyal.length === 0 ? (
          <p className={`${card} text-ink-soft p-5 text-sm`}>
            Belum ada pesanan di {label}.
          </p>
        ) : (
          <ol className={`${card} divide-rule divide-y overflow-hidden`}>
            {loyal.map((c, i) => (
              <li key={c.wa} className="flex items-center gap-3 p-4">
                <span className="text-ink-soft w-5 shrink-0 text-sm tabular-nums">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">
                    {c.name}
                    <span className="text-ink-soft ml-2 font-normal tabular-nums">
                      {displayWa(c.wa)}
                    </span>
                  </p>
                  <p className="text-ink-soft text-[0.8125rem] tabular-nums">
                    {c.orders} pesanan · terakhir {formatShortDate(c.lastDate)}
                  </p>
                </div>
                <p className="shrink-0 text-sm font-semibold tabular-nums">
                  {formatRupiah(c.total)}
                </p>
                <a
                  href={waLink(
                    c.wa,
                    `Halo ${c.name}, terima kasih sudah sering pesan di ${storeName}!`,
                  )}
                  target="_blank"
                  rel="noopener"
                  aria-label={`Chat ${c.name} di WhatsApp (tab baru)`}
                  title="Chat di WhatsApp"
                  className={`${textAction} min-w-11 shrink-0 justify-center`}
                >
                  <MessageCircle aria-hidden className="size-4" />
                </a>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section aria-labelledby="disapa">
        <h2 id="disapa" className="text-base font-semibold">
          Perlu disapa lagi
        </h2>
        <p className="text-ink-soft mt-1 mb-3 text-xs">
          Pernah pesan minimal 2 kali, tapi tidak ikut 2 Pre Order terakhir yang
          sudah selesai. Dihitung dari semua bulan.
        </p>
        {lapsed.length === 0 ? (
          <p className={`${card} text-ink-soft p-5 text-sm`}>
            Pelanggan rutin Anda masih ikut Pre Order terakhir.
          </p>
        ) : (
          <ul className={`${card} divide-rule divide-y overflow-hidden`}>
            {lapsed.map((c) => (
              <li key={c.wa} className="flex items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">
                    {c.name}
                    <span className="text-ink-soft ml-2 font-normal tabular-nums">
                      {displayWa(c.wa)}
                    </span>
                  </p>
                  <p className="text-ink-soft text-[0.8125rem] tabular-nums">
                    {c.orders} pesanan · terakhir {formatShortDate(c.lastDate)}
                  </p>
                </div>
                <a
                  href={waLink(
                    c.wa,
                    `Halo ${c.name}! ${storeName} buka Pre Order lagi. Pesan di sini: ${storeUrl}`,
                  )}
                  target="_blank"
                  rel="noopener"
                  className={`${textAction} shrink-0`}
                >
                  <MessageCircle aria-hidden className="size-4" />
                  Sapa
                  <span className="sr-only">
                    {" "}
                    {c.name} di WhatsApp (tab baru)
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

/** Satu angka berlabel di kartu mobile. */
function Figure({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-ink-soft text-xs">{label}</dt>
      <dd className="font-semibold">{children}</dd>
    </div>
  );
}

/** Persentase kuota terjual sebagai batang kecil; "–" bila PO tidak memberi kuota. */
function Meter({ value }: { value: number | null }) {
  if (value === null)
    return (
      <span className="text-ink-soft" title="Tidak ada kuota">
        –
      </span>
    );
  const pct = Math.round(value * 100);
  return (
    <span className="flex items-center gap-2">
      <span
        aria-hidden
        className="bg-field h-1.5 w-16 overflow-hidden rounded-full"
      >
        <span
          className={`block h-full rounded-full ${value >= 0.9 ? "bg-ink" : value < 0.5 ? "bg-gray-400" : "bg-ink-soft"}`}
          style={{ width: `${pct}%` }}
        />
      </span>
      <span className="tabular-nums">{pct}%</span>
    </span>
  );
}
