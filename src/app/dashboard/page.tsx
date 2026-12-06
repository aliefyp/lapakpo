import { Suspense } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import type { Metadata } from "next";
import {
  BellRing,
  Bike,
  CalendarCheck,
  CalendarPlus,
  ChevronRight,
  CircleCheck,
  HandCoins,
  Plus,
  Store,
  type LucideIcon,
} from "lucide-react";
import { CopyButton } from "@/components/owner/copy-button";
import { OwnerPage } from "@/components/owner/owner-page";
import { PushCard } from "@/components/owner/push-card";
import { OverviewSkeleton } from "@/components/owner/skeleton";
import {
  EmptyState,
  Pill,
  Tile,
  card,
  primaryButton,
  secondaryButton,
} from "@/components/owner/ui";
import {
  agenda,
  attentionRows,
  type AttentionRow,
} from "@/lib/domain/overview";
import {
  monthLabel,
  monthShort,
  monthlyTrend,
  recentClosedPos,
  summarizeMonth,
  topMenus,
} from "@/lib/domain/keuangan";
import { isPoOpen } from "@/lib/domain/schedule";
import { daySummary } from "@/lib/domain/kitchen";
import { PoDates } from "@/components/owner/po-dates";
import { formatDay, formatRupiah } from "@/lib/domain/format";
import { getFinance, getOverview, requireOwner } from "@/lib/owner";
import { pushConfigured } from "@/lib/push";

export const metadata: Metadata = {
  title: "Dashboard · Lapak PO",
  robots: { index: false },
};

export default function DashboardPage() {
  return (
    <OwnerPage
      title="Dashboard"
      description="Yang perlu Anda tangani, dan ringkasan semua Pre Order."
      wide
      action={
        <Link href="/dashboard/po/baru" className={secondaryButton}>
          <Plus aria-hidden className="size-5" />
          Buat Pre Order
        </Link>
      }
    >
      <Suspense fallback={<OverviewSkeleton />}>
        <Home />
      </Suspense>
    </OwnerPage>
  );
}

/** Toko draf belum terlihat pemesan sampai nomor WhatsApp diisi. */
function CompleteStoreCard() {
  return (
    <div className={`${card} flex flex-wrap items-center gap-4 p-4`}>
      <Tile index={2}>
        <Store aria-hidden className="size-5" />
      </Tile>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">Lengkapi data toko</p>
        <p className="text-ink-soft text-sm">
          Link toko belum bisa dibuka pemesan sampai nomor WhatsApp diisi.
        </p>
      </div>
      <Link href="/dashboard/toko" className={primaryButton}>
        Isi sekarang
      </Link>
    </div>
  );
}

async function Home() {
  const owner = await requireOwner();
  if (!owner.store) return <p>Toko belum terhubung.</p>;
  const { store } = owner;
  const pushOn = pushConfigured();
  const [overview, h, subscriptions, finance] = await Promise.all([
    getOverview({ supabase: owner.supabase, store }),
    headers(),
    pushOn
      ? owner.supabase.from("push_subscriptions").select("endpoint")
      : null,
    getFinance({ supabase: owner.supabase, store }),
  ]);
  const { pos, opens, orders, today } = overview;
  const storeUrl = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}/${store.slug}`;

  const attention = attentionRows(pos, orders);
  const days = agenda(pos, orders, today);
  const month = today.slice(0, 7);
  const monthSum = summarizeMonth(finance.pos, finance.orders, month);
  const trend = monthlyTrend(finance.pos, finance.orders, month, 6);
  const menus = topMenus(finance.pos, finance.orders, month);
  const closed = recentClosedPos(finance.pos, finance.orders, (po) =>
    isPoOpen(po),
  );

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
      <div className="flex min-w-0 flex-col gap-8">
        {!store.wa_number && <CompleteStoreCard />}
        {pushOn && (
          <PushCard
            publicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!}
            endpoints={(subscriptions?.data ?? []).map((s) => s.endpoint)}
          />
        )}
        <Section title="Perlu ditangani">
          {attention.length === 0 ? (
            <EmptyState compact icon={CircleCheck} title="Semua beres">
              Tidak ada pesanan yang menunggu konfirmasi, ongkir, atau
              pembayaran.
            </EmptyState>
          ) : (
            <ul className={`${card} divide-rule divide-y overflow-hidden`}>
              {attention.map((row) => (
                <li key={`${row.kind}-${row.poId}`}>
                  <AttentionItem row={row} />
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Pre Order yang sedang buka">
          {opens.length > 0 ? (
            <ul className={`${card} divide-rule divide-y overflow-hidden`}>
              {opens.map(({ po, board }) =>
                board ? (
                  <li key={po.id}>
                    <OpenPoRow
                      po={po}
                      board={board}
                      timezone={store.timezone}
                    />
                  </li>
                ) : null,
              )}
            </ul>
          ) : (
            <EmptyState
              icon={CalendarPlus}
              title="Belum ada Pre Order yang sedang buka"
              action={
                <Link href="/dashboard/po" className={primaryButton}>
                  Lihat semua Pre Order
                </Link>
              }
            >
              Pemesan hanya melihat info toko sampai ada yang dibuka. Buka salah
              satu Pre Order yang ada, atau buat yang baru dengan tombol di
              atas.
            </EmptyState>
          )}
        </Section>

        {closed.length > 0 && (
          <Section title="Pre Order terakhir">
            <ul className={`${card} divide-rule divide-y overflow-hidden`}>
              {closed.map((c) => (
                <li key={c.id}>
                  <Link href={`/dashboard/po/${c.id}`} className={rowLink}>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="truncate text-sm font-semibold">
                          {c.title}
                        </span>
                        <span className="shrink-0 text-sm font-semibold tabular-nums">
                          {formatRupiah(c.omzet)}
                        </span>
                      </div>
                      <span className="text-ink-soft block text-[0.8125rem] tabular-nums">
                        {formatDay(c.delivery_date, today)} · {c.orders} pesanan
                      </span>
                    </div>
                    <ChevronRight
                      aria-hidden
                      className="text-ink-soft size-4 shrink-0"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-8">
        <StoreLinkRow url={storeUrl} />

        <Section title="Agenda kirim">
          {days.length === 0 ? (
            <EmptyState
              compact
              tone={2}
              icon={CalendarCheck}
              title="Tidak ada kiriman dekat"
            >
              Pesanan yang harus keluar hari ini atau besok muncul di sini.
            </EmptyState>
          ) : (
            <ul className={`${card} divide-rule divide-y overflow-hidden`}>
              {days.map((row) => (
                <li key={`${row.poId}-${row.date}`}>
                  <Link
                    href={`/dashboard/po/${row.poId}?tab=antar`}
                    className={rowLink}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">
                        {formatDay(row.date, today)}
                      </span>
                      <span className="text-ink-soft block truncate text-[0.8125rem]">
                        {row.poTitle} · {row.delivery} antar · {row.pickup}{" "}
                        ambil
                      </span>
                    </span>
                    {row.notReady > 0 ? (
                      <Pill tone="warning">{row.notReady} belum siap</Pill>
                    ) : (
                      <Pill tone="positive">Siap semua</Pill>
                    )}
                    <ChevronRight
                      aria-hidden
                      className="text-ink-soft size-4 shrink-0"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title={`Keuangan · ${monthLabel(month)}`}>
          <FinanceCard summary={monthSum} trend={trend} menus={menus} />
        </Section>
      </div>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const id = `bagian-${title.split(" ·")[0].toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-3 text-base font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Sudut hover mengikuti kartu (overflow-hidden); cincin fokus masuk ke dalam supaya tidak terpotong. */
const rowLink =
  "hover:bg-gray-50 flex items-center gap-3 p-4 transition-colors focus-visible:[outline-offset:-2px]";

const KIND: Record<AttentionRow["kind"], { icon: LucideIcon; index: number }> =
  {
    baru: { icon: BellRing, index: 3 },
    ongkir: { icon: Bike, index: 2 },
    "belum-bayar": { icon: HandCoins, index: 1 },
  };

function attentionText(row: AttentionRow) {
  switch (row.kind) {
    case "baru":
      return `${row.count} pesanan baru menunggu konfirmasi`;
    case "ongkir":
      return `${row.count} pesanan antar belum ada ongkir`;
    case "belum-bayar":
      return `${row.count} pesanan belum lunas · ${formatRupiah(row.amount)}`;
  }
}

function AttentionItem({ row }: { row: AttentionRow }) {
  const { icon: Icon, index } = KIND[row.kind];
  return (
    <Link href={row.href} className={rowLink}>
      <Tile index={index}>
        <Icon className="size-[1.125rem]" strokeWidth={1.75} />
      </Tile>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">
          {attentionText(row)}
        </span>
        <span className="text-ink-soft block truncate text-[0.8125rem]">
          {row.poTitle}
        </span>
      </span>
      <ChevronRight aria-hidden className="text-ink-soft size-4 shrink-0" />
    </Link>
  );
}

function OpenPoRow({
  po,
  board,
  timezone,
}: {
  po: Awaited<ReturnType<typeof getOverview>>["opens"][number]["po"];
  board: NonNullable<
    Awaited<ReturnType<typeof getOverview>>["opens"][number]["board"]
  >;
  timezone: string;
}) {
  const summary = daySummary(board.orders);
  return (
    <Link href={`/dashboard/po/${po.id}`} className={rowLink}>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <div className="flex min-w-0 items-center gap-x-2.5">
            <span className="truncate text-sm font-semibold">{po.title}</span>
            <Pill tone="positive">Buka</Pill>
          </div>
          <span className="text-ink-soft text-[0.8125rem] whitespace-nowrap tabular-nums">
            <span className="text-ink font-semibold">
              {summary.count} pesanan
            </span>
            {` · ${formatRupiah(summary.total)}`}
          </span>
        </div>
        <div className="mt-2.5">
          <PoDates po={po} timezone={timezone} />
        </div>
      </div>
      <ChevronRight aria-hidden className="text-ink-soft size-4 shrink-0" />
    </Link>
  );
}

/** Link toko ringkas di dashboard: alamat dan tombol salin. Link ini selalu membuka PO yang dibuka. */
function StoreLinkRow({ url }: { url: string }) {
  const { host, pathname } = new URL(url);
  return (
    <Section title="Link toko">
      <div className="bg-sidebar text-sidebar-ink flex flex-col gap-4 rounded-3xl p-5">
        <p className="bg-sidebar-hover ring-sidebar-edge rounded-2xl px-4 py-3 text-sm [overflow-wrap:anywhere] ring-1">
          <span className="text-sidebar-ink">{host}</span>
          <span className="text-brand font-semibold">
            {pathname === "/" ? "" : pathname}
          </span>
        </p>
        <div className="grid grid-cols-2 gap-2">
          <CopyButton
            text={url}
            label="Salin link"
            className="bg-brand text-brand-ink hover:bg-brand/90 inline-flex h-11 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-[background-color,transform] active:scale-[0.98]"
          />
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`Pesan lewat link ini: ${url}`)}`}
            target="_blank"
            rel="noopener"
            className="border-sidebar-edge hover:bg-sidebar-hover inline-flex h-11 items-center justify-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors"
          >
            Bagikan
            <span className="sr-only"> (tab baru)</span>
          </a>
        </div>
      </div>
    </Section>
  );
}

/** Ringkasan keuangan untuk dashboard. Seluruh card mengarah ke halaman Keuangan. */
function FinanceCard({
  summary,
  trend,
  menus,
}: {
  summary: ReturnType<typeof summarizeMonth>;
  trend: ReturnType<typeof monthlyTrend>;
  menus: ReturnType<typeof topMenus>;
}) {
  const peak = Math.max(...trend.map((t) => t.omzet), 1);
  return (
    <Link
      href="/dashboard/keuangan"
      className={`${card} block p-4 transition-colors hover:bg-gray-50`}
    >
      <p className="text-ink-soft text-[0.8125rem]">Omzet bulan ini</p>
      <p className="mt-1 text-2xl font-bold tabular-nums">
        {formatRupiah(summary.omzet)}
      </p>
      <p className="text-ink-soft mt-1 text-sm tabular-nums">
        {summary.orders} pesanan dari {summary.pos} Pre Order
      </p>

      <div className="mt-4 flex h-16 items-end gap-1.5">
        {trend.map((t) => (
          <div
            key={t.month}
            className="flex h-full min-w-0 flex-1 flex-col justify-end"
            title={`${monthShort(t.month)}: ${formatRupiah(t.omzet)}`}
          >
            <div
              className={`w-full rounded-t ${t.month === summary.month ? "bg-ink" : "bg-field"}`}
              style={{
                height: `${Math.max((t.omzet / peak) * 100, t.omzet > 0 ? 6 : 0)}%`,
              }}
            />
            <span className="text-ink-soft mt-1 truncate text-center text-[0.625rem]">
              {monthShort(t.month)}
            </span>
          </div>
        ))}
      </div>

      {menus.length > 0 && (
        <div className="border-rule mt-4 border-t pt-3">
          <p className="text-ink-soft text-xs font-semibold">Menu terlaris</p>
          <ul className="mt-2 space-y-1.5 text-sm">
            {menus.map((m) => (
              <li key={m.name} className="flex justify-between gap-3">
                <span className="min-w-0 truncate">{m.name}</span>
                <span className="shrink-0 font-semibold tabular-nums">
                  {m.qty}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Link>
  );
}
