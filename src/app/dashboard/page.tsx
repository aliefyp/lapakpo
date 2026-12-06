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
  Clock,
  HandCoins,
  Plus,
  Store,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { CopyButton } from "@/components/owner/copy-button";
import { OwnerPage } from "@/components/owner/owner-page";
import { PoDates } from "@/components/owner/po-dates";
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
  monthMoney,
  poTrend,
  type AttentionRow,
} from "@/lib/domain/overview";
import { daySummary, quotaRecap } from "@/lib/domain/kitchen";
import { formatDay, formatRupiah, formatShortDate } from "@/lib/domain/format";
import { getOverview, requireOwner } from "@/lib/owner";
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
  const [overview, h, subscriptions] = await Promise.all([
    getOverview({ supabase: owner.supabase, store }),
    headers(),
    pushOn
      ? owner.supabase.from("push_subscriptions").select("endpoint")
      : null,
  ]);
  const { pos, opens, orders, today } = overview;
  const storeUrl = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}/${store.slug}`;

  const attention = attentionRows(pos, orders);
  const days = agenda(pos, orders, today);
  const month = today.slice(0, 7);
  const money = monthMoney(orders, month);
  const trend = poTrend(pos, orders);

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

        <Section title="Pre Order yang dibuka">
          {opens.length > 0 ? (
            <div className="flex flex-col gap-4">
              {opens.map(({ po, board }) =>
                board ? (
                  <OpenPo
                    key={po.id}
                    po={po}
                    timezone={store.timezone}
                    storeUrl={storeUrl}
                    board={board}
                  />
                ) : null,
              )}
            </div>
          ) : (
            <EmptyState
              icon={CalendarPlus}
              title="Belum ada Pre Order yang dibuka"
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

        <Section title={`Uang · ${monthLabel(month)}`}>
          {money.orders === 0 ? (
            <EmptyState
              compact
              tone={1}
              icon={Wallet}
              title="Belum ada pesanan bulan ini"
            >
              Uang masuk dan tagihan tampil di sini untuk pesanan yang dikirim
              bulan ini.
            </EmptyState>
          ) : (
            <div className={`${card} p-4`}>
              <dl className="space-y-2.5 text-sm tabular-nums">
                <MoneyRow label="Sudah diterima" value={money.collected} />
                <MoneyRow
                  label="Belum dibayar"
                  value={money.outstanding}
                  warn={money.outstanding > 0}
                />
              </dl>
              <p className="text-ink-soft mt-3 text-[0.8125rem]">
                Dari {money.orders} pesanan yang tanggal kirimnya bulan ini.
                Pesanan batal tidak dihitung.
              </p>
              {trend.some((row) => row.value > 0) && (
                <div className="border-rule mt-4 border-t pt-4">
                  <h3 className="text-ink-soft text-xs font-semibold">
                    Nilai pesanan per Pre Order
                  </h3>
                  <TrendBars rows={trend} />
                </div>
              )}
            </div>
          )}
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
    tutup: { icon: Clock, index: 0 },
    ongkir: { icon: Bike, index: 2 },
    "belum-bayar": { icon: HandCoins, index: 1 },
  };

function attentionText(row: AttentionRow) {
  switch (row.kind) {
    case "baru":
      return `${row.count} pesanan baru menunggu konfirmasi`;
    case "tutup":
      return row.amount <= 1
        ? "Pre Order tutup kurang dari 1 jam lagi"
        : `Pre Order tutup ${row.amount} jam lagi`;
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
          {row.kind === "tutup" && ` · ${row.count} pesanan sejauh ini`}
        </span>
      </span>
      <ChevronRight aria-hidden className="text-ink-soft size-4 shrink-0" />
    </Link>
  );
}

function OpenPo({
  po,
  timezone,
  storeUrl,
  board,
}: {
  po: Awaited<ReturnType<typeof getOverview>>["opens"][number]["po"];
  timezone: string;
  storeUrl: string;
  board: NonNullable<
    Awaited<ReturnType<typeof getOverview>>["opens"][number]["board"]
  >;
}) {
  const summary = daySummary(board.orders);
  const quotas = quotaRecap(board.orders, board.menu)
    .filter((row) => row.quota !== null)
    .map((row) => ({ ...row, left: Math.max(row.quota! - row.qty, 0) }))
    .sort((a, b) => a.left - b.left)
    .slice(0, 5);
  return (
    <div className={`${card} p-4 sm:p-5`}>
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <h3 className="text-lg font-bold">{po.title}</h3>
        <Pill tone="positive">Buka</Pill>
      </div>
      <div className="mt-3">
        <PoDates po={po} timezone={timezone} />
      </div>
      <p className="mt-3 text-sm">
        <span className="font-semibold">{summary.count} pesanan</span>
        <span className="text-ink-soft tabular-nums">
          {" "}
          · {formatRupiah(summary.total)}
        </span>
      </p>

      {quotas.length > 0 && (
        <div className="border-rule mt-4 border-t pt-4">
          <h4 className="text-ink-soft text-xs font-semibold">Sisa kuota</h4>
          <ul className="mt-2 space-y-3">
            {quotas.map((row) => (
              <li key={row.name}>
                <div className="flex items-baseline gap-3 text-sm">
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {row.name}
                  </span>
                  <span
                    className={`tabular-nums ${row.left === 0 ? "text-danger font-semibold" : "text-ink-soft"}`}
                  >
                    {row.left === 0 ? "Habis" : `Sisa ${row.left}`} dari{" "}
                    {row.quota}
                  </span>
                </div>
                <div
                  aria-hidden
                  className="bg-field mt-1.5 h-2 overflow-hidden rounded-full"
                >
                  <div
                    className={`h-full rounded-full ${row.left === 0 ? "bg-danger" : "bg-ink"}`}
                    style={{
                      width: `${Math.min((row.qty / row.quota!) * 100, 100)}%`,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        <Link href={`/dashboard/po/${po.id}`} className={primaryButton}>
          Lihat pesanan
        </Link>
        <Link
          href={`/dashboard/pesanan/baru?po=${po.id}`}
          className={secondaryButton}
        >
          <Plus aria-hidden className="size-4" />
          Tambah pesanan
        </Link>
        <CopyButton text={`${storeUrl}/${po.id}`} label="Salin link PO" />
      </div>
    </div>
  );
}

function MoneyRow({
  label,
  value,
  warn = false,
}: {
  label: string;
  value: number;
  warn?: boolean;
}) {
  return (
    <div className="flex items-baseline gap-3">
      <dt className="text-ink-soft flex-1">{label}</dt>
      <dd
        className={`text-base font-semibold ${warn ? "text-pill-warning-ink" : ""}`}
      >
        {formatRupiah(value)}
      </dd>
    </div>
  );
}

function TrendBars({ rows }: { rows: ReturnType<typeof poTrend> }) {
  const max = Math.max(...rows.map((row) => row.value), 1);
  return (
    <ul className="mt-3 space-y-3">
      {rows.map((row) => (
        <li key={row.id}>
          <div className="flex items-baseline gap-3 text-sm">
            <span className="min-w-0 flex-1 truncate">
              {row.title}
              <span className="text-ink-soft">
                {" "}
                · {formatShortDate(row.delivery_date)}
              </span>
            </span>
            <span className="font-medium tabular-nums">
              {formatRupiah(row.value)}
            </span>
          </div>
          <div
            aria-hidden
            className="bg-field mt-1.5 h-2 overflow-hidden rounded-full"
          >
            <div
              className="bg-ink h-full rounded-full"
              style={{ width: `${(row.value / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function monthLabel(month: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00Z`));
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
