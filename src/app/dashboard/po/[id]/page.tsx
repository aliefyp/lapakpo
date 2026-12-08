import { Suspense } from "react";
import { addressMapsUrl, rowPoint } from "@/lib/domain/location";
import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import type { Metadata } from "next";
import {
  ArrowLeft,
  BellRing,
  Bike,
  Calculator,
  CalendarX,
  Check,
  ChevronRight,
  ClipboardList,
  DoorOpen,
  HandCoins,
  LayoutGrid,
  List,
  Table2,
  MapPin,
  MessageCircle,
  Pencil,
  Plus,
  SearchX,
  ShoppingBag,
  Store,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Attribution } from "@/components/attribution";
import { openPreOrder } from "@/app/dashboard/po/actions";
import { ChatProvider } from "@/components/owner/chat-context";
import { ActionButton } from "@/components/owner/confirm-button";
import { ChipRow } from "@/components/owner/chip-row";
import { CopyButton } from "@/components/owner/copy-button";
import { ExportCard } from "@/components/owner/export-card";
import { isPro } from "@/lib/domain/plan";
import { OrderCard } from "@/components/owner/order-card";
import { OrdersTable } from "@/components/owner/orders-table";
import { OrderSearch } from "@/components/owner/order-search";
import { BoardSkeleton } from "@/components/owner/skeleton";
import { RefreshButton } from "@/components/owner/refresh-button";
import { ViewTabs } from "@/components/owner/view-tabs";
import { PoDates } from "@/components/owner/po-dates";
import { BulkAdvanceButton } from "@/components/owner/status-button";
import {
  EmptyState,
  Pill,
  Tile,
  card,
  primaryButton,
  secondaryButton,
  textAction,
} from "@/components/owner/ui";
import { lineName } from "@/lib/domain/addons";
import {
  formatDateChoices,
  formatRupiah,
  formatShortDate,
} from "@/lib/domain/format";
import {
  ORDER_FILTERS,
  customerChatText,
  type ChatContext,
  attention,
  daySummary,
  deliveryText,
  matchesFilter,
  matchesSearch,
  nextStatus,
  quotaRecap,
  recapText,
  type OrderFilter,
} from "@/lib/domain/kitchen";
import { isPoOpen } from "@/lib/domain/schedule";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/domain/status";
import { displayWa, waLink } from "@/lib/domain/whatsapp";
import {
  getDashboard,
  getPoProfit,
  requireOwner,
  type DashboardOrder,
  type DashboardPo,
  type QuotaLine,
} from "@/lib/owner";

export const metadata: Metadata = {
  title: "Pesanan · Lapak PO",
  robots: { index: false },
};

type Props = PageProps<"/dashboard/po/[id]">;
type Tab = "pesanan" | "rekap" | "antar";

const STATUS_DOT: Record<OrderStatus, string> = {
  baru: "bg-st-new",
  dikonfirmasi: "bg-st-work",
  diproses: "bg-st-work",
  siap: "bg-st-ready",
  dikirim: "bg-st-ready",
  selesai: "bg-st-done",
  batal: "bg-st-done",
};

/** Arti tiap status dalam bahasa dapur, tampil di samping judul grup. */
const STATUS_HINT: Record<OrderStatus, string> = {
  baru: "Belum dibalas atau disepakati di WhatsApp",
  dikonfirmasi: "Sudah disepakati, belum mulai dibuat",
  diproses: "Sedang dibuat",
  siap: "Sudah jadi, tinggal diambil atau diantar",
  dikirim: "Sedang di jalan ke pemesan",
  selesai: "Sudah diterima pemesan",
  batal: "Tidak dihitung di rekap dan tagihan",
};

const STATUS_ORDER: OrderStatus[] = [
  "baru",
  "dikonfirmasi",
  "diproses",
  "siap",
  "dikirim",
  "selesai",
  "batal",
];

const FILTER_LABEL: Record<OrderFilter, string> = {
  baru: "Perlu dikonfirmasi",
  "belum-bayar": "Belum dibayar",
  ongkir: "Ongkir kosong",
};

const pad = "px-4 lg:px-8";
/** Cincin fokus masuk ke dalam pada baris yang bisa digeser, supaya tidak terpotong. */
const insetFocus = "focus-visible:[outline-offset:-2px]";

export default function PoOrdersPage({ params, searchParams }: Props) {
  return (
    <div className="flex flex-1 flex-col pb-20 sm:pb-0">
      <Suspense fallback={<BoardSkeleton />}>
        <Dashboard params={params} searchParams={searchParams} />
      </Suspense>
      <Attribution />
    </div>
  );
}

async function Dashboard({ params, searchParams }: Props) {
  const [{ id }, search] = await Promise.all([params, searchParams]);
  const pick = (key: string) =>
    typeof search[key] === "string" ? (search[key] as string) : undefined;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const owner = await requireOwner();
  if (!owner.store) {
    return (
      <main className={`${pad} max-w-xl flex-1 py-8`}>
        <h1 className="text-2xl leading-tight font-bold tracking-[-0.01em]">
          Toko belum terhubung
        </h1>
        <p className="text-ink-soft mt-2">
          Akun ini belum punya toko. Hubungi tim bitbaki.com untuk menghubungkan
          toko Anda.
        </p>
      </main>
    );
  }

  const { store } = owner;
  const h = await headers();
  const storeUrl = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}/${store.slug}`;
  const data = await getDashboard({ supabase: owner.supabase, store }, id);
  const { po } = data;
  if (!po) notFound();
  const tab: Tab =
    pick("tab") === "rekap"
      ? "rekap"
      : pick("tab") === "antar"
        ? "antar"
        : "pesanan";
  const filter = ORDER_FILTERS.find((f) => f === pick("filter")) ?? null;
  const query = (pick("q") ?? "").trim().slice(0, 60);
  const table = pick("tampil") === "tabel";
  // PO beberapa tanggal: saring semua tab per tanggal antar/ambil.
  const days = po.delivery_dates;
  const day =
    days.length > 1 ? (days.find((d) => d === pick("tanggal")) ?? null) : null;
  const orders = day
    ? data.orders.filter((o) => o.delivery_date === day)
    : data.orders;
  // Teks rekap dan daftar antar menyebut tanggal yang sedang dilihat.
  const scope = { ...po, delivery_dates: day ? [day] : days };
  const base = `/dashboard/po/${po.id}`;
  // Tab selalu dibawa; filter dan pencarian hanya bila diminta.
  const href = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    const merged = {
      tab,
      tampil: table ? "tabel" : undefined,
      tanggal: day ?? undefined,
      ...patch,
    };
    for (const [k, v] of Object.entries(merged))
      if (v && !(k === "tab" && v === "pesanan")) next.set(k, v);
    const query = next.toString();
    return query ? `${base}?${query}` : base;
  };

  const summary = daySummary(orders);
  const todo = attention(orders);
  const counts: Record<OrderFilter, number> = {
    baru: todo.waiting,
    "belum-bayar": todo.unpaidCount,
    ongkir: todo.missingShipping,
  };
  const open = isPoOpen(po);
  const draft = po.status === "draft";
  const chat = {
    storeName: store.name,
    storeUrl,
    deliveryDate: po.delivery_date,
    paymentInfo: store.payment_info,
  };
  const cancelled = orders.filter((o) => o.status === "batal").length;
  const live = orders.filter((o) => o.status !== "batal");
  const allDone = live.length > 0 && live.every((o) => o.status === "selesai");
  const shown = orders.filter(
    (o) => matchesFilter(o, filter) && matchesSearch(o, query),
  );
  const narrowed = Boolean(filter || query);

  return (
    <main className="flex flex-1 flex-col">
      <div className={`${pad} pt-5 lg:pt-8`}>
        <div className="-mx-3 mb-1 flex items-center justify-between">
          <Link href="/dashboard/po" className={textAction}>
            <ArrowLeft aria-hidden className="size-4" />
            Pre Order
          </Link>
          {/* Di HP "Tambah pesanan" melayang di bawah, jadi Muat ulang tetap di baris atas. */}
          <span className="sm:hidden">
            <RefreshButton />
          </span>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h1 className="text-2xl leading-tight font-bold tracking-[-0.01em] text-balance">
                {po.title}
              </h1>
              <PoStatePill po={po} />
              <Link
                href={`${base}/ubah`}
                aria-label="Ubah Pre Order"
                title="Ubah Pre Order"
                className={`${textAction} -my-2 -ml-1 w-11 justify-center px-0`}
              >
                <Pencil aria-hidden className="size-4" />
              </Link>
            </div>
            <div className="mt-3">
              <PoDates po={po} timezone={store.timezone} />
            </div>
            <p className="mt-2 text-sm md:hidden">
              <span className="font-medium">
                {summary.count} pesanan · {summary.delivery} antar ·{" "}
                {summary.pickup} ambil
              </span>{" "}
              <span className="text-ink-soft tabular-nums">
                · {formatRupiah(summary.total)}
              </span>
            </p>
          </div>
          <div className="hidden items-center gap-2 self-start sm:flex">
            <RefreshButton />
            {draft && (
              <ActionButton
                action={openPreOrder.bind(null, po.id)}
                className={primaryButton}
              >
                <DoorOpen aria-hidden className="size-4" />
                Buka PO
              </ActionButton>
            )}
            <Link
              href={`/dashboard/pesanan/baru?po=${po.id}`}
              className={draft ? secondaryButton : primaryButton}
            >
              <Plus aria-hidden className="size-4" />
              Tambah pesanan
            </Link>
          </div>
        </div>

        {tab === "pesanan" && (
          <div className="mt-6 hidden gap-3 md:grid md:grid-cols-2 xl:grid-cols-4">
            <Kpi
              index={0}
              icon={ShoppingBag}
              label="Pesanan"
              value={String(summary.count)}
              note={`${summary.delivery} antar · ${summary.pickup} ambil`}
              href={narrowed ? href({}) : undefined}
            />
            <Kpi
              index={1}
              icon={Wallet}
              label="Nilai pesanan"
              value={formatRupiah(summary.total)}
              money
              note={
                cancelled > 0
                  ? `${cancelled} batal tidak dihitung`
                  : "Semua pesanan aktif"
              }
            />
            <Kpi
              index={2}
              icon={HandCoins}
              label="Belum dibayar"
              value={formatRupiah(todo.unpaidTotal)}
              money
              quiet={todo.unpaidTotal === 0}
              note={
                todo.unpaidCount > 0
                  ? `${todo.unpaidCount} pesanan perlu ditagih`
                  : "Semua lunas"
              }
              href={
                todo.unpaidCount > 0
                  ? href({ filter: "belum-bayar" })
                  : undefined
              }
              selected={filter === "belum-bayar"}
            />
            <Kpi
              index={3}
              icon={BellRing}
              label="Perlu dikonfirmasi"
              value={String(todo.waiting)}
              quiet={todo.waiting === 0}
              note={
                todo.waiting > 0
                  ? "Pesanan baru menunggu"
                  : "Tidak ada yang menunggu"
              }
              href={todo.waiting > 0 ? href({ filter: "baru" }) : undefined}
              selected={filter === "baru"}
            />
          </div>
        )}
      </div>

      {days.length > 1 && (
        <DayFilter
          days={days}
          day={day}
          counts={Object.fromEntries(
            days.map((d) => [
              d,
              data.orders.filter(
                (o) => o.delivery_date === d && o.status !== "batal",
              ).length,
            ]),
          )}
          href={href}
        />
      )}
      <ViewTabs
        label="Tampilan"
        className={`mt-5 ${pad}`}
        items={(
          [
            ["pesanan", "Pesanan", List],
            ["rekap", "Rekap produksi", ClipboardList],
            ["antar", "Antar & ambil", Bike],
          ] as const
        ).map(([key, label, icon]) => ({
          key,
          label,
          icon,
          href: href({ tab: key }),
          current: tab === key,
        }))}
      />

      <div className={`${pad} flex-1 pt-5 pb-10`}>
        {data.orders.length === 0 ? (
          <EmptyPo storeUrl={storeUrl} open={open} poId={po.id} />
        ) : orders.length === 0 ? (
          <EmptyState
            compact
            icon={CalendarX}
            title={`Belum ada pesanan untuk ${formatShortDate(day!)}`}
            action={
              <Link
                href={href({ tanggal: undefined })}
                className={secondaryButton}
              >
                Semua tanggal
              </Link>
            }
          >
            Pesanan untuk tanggal ini muncul di sini begitu pemesan memilihnya.
          </EmptyState>
        ) : tab === "pesanan" ? (
          <ChatProvider value={chat}>
            <div
              className={`flex flex-col gap-6 ${table ? "" : "xl:grid xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start"}`}
            >
              <div className="flex min-w-0 flex-col gap-5">
                {allDone && !narrowed && (
                  <DonePanel
                    count={live.length}
                    total={summary.total}
                    unpaid={todo.unpaidTotal}
                  />
                )}
                <Toolbar
                  base={base}
                  filter={filter}
                  query={query}
                  counts={counts}
                  href={href}
                  table={table}
                  tampil={table ? "tabel" : undefined}
                />
                {narrowed && shown.length > 0 && (
                  <p className="text-ink-soft -mt-2 text-sm">
                    {shown.length} dari {orders.length} pesanan
                    {filter && ` · ${FILTER_LABEL[filter]}`}
                    {query && ` · “${query}”`} ·{" "}
                    <Link
                      href={href({})}
                      className="text-ink font-medium underline underline-offset-2"
                    >
                      Tampilkan semua
                    </Link>
                  </p>
                )}
                {shown.length === 0 ? (
                  <EmptyState
                    compact
                    icon={SearchX}
                    title="Tidak ada pesanan yang cocok"
                    action={
                      <Link href={href({})} className={secondaryButton}>
                        Tampilkan semua
                      </Link>
                    }
                  >
                    Coba nama, kode, atau menu lain, atau lepas saringannya.
                  </EmptyState>
                ) : (
                  <>
                    <div className={table ? "md:hidden" : ""}>
                      <StatusBoard
                        orders={shown}
                        foldFinished={!narrowed}
                        showDate={days.length > 1 && !day}
                      />
                    </div>
                    {table && (
                      <div className="hidden md:block">
                        <OrdersTable orders={shown} />
                      </div>
                    )}
                  </>
                )}
              </div>
              <aside
                aria-labelledby="produksi"
                className={table ? "" : "xl:sticky xl:top-16"}
              >
                <QuotaPanel
                  orders={orders}
                  menu={data.menu}
                  showQuota={!day}
                  more={href({ tab: "rekap" })}
                />
              </aside>
            </div>
          </ChatProvider>
        ) : tab === "rekap" ? (
          <Recap
            po={scope}
            orders={orders}
            menu={data.menu}
            showQuota={!day}
            pro={isPro(store)}
            profit={
              <Suspense
                fallback={<div className={`${card} h-56 animate-pulse`} />}
              >
                <ProfitCard
                  owner={{ supabase: owner.supabase, store }}
                  poId={po.id}
                />
              </Suspense>
            }
          />
        ) : (
          <Deliveries po={scope} orders={orders} chat={chat} />
        )}
        {/* Di HP aksi utama melayang di jangkauan jempol, di atas navigasi bawah. Selama PO masih
            draf, aksi utamanya membuka PO. */}
        {draft ? (
          <ActionButton
            action={openPreOrder.bind(null, po.id)}
            className={`${primaryButton} shadow-float fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 h-12 rounded-full px-5 sm:hidden`}
          >
            <DoorOpen aria-hidden className="size-5" />
            Buka PO
          </ActionButton>
        ) : (
          <Link
            href={`/dashboard/pesanan/baru?po=${po.id}`}
            className={`${primaryButton} shadow-float fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 h-12 rounded-full px-5 sm:hidden`}
          >
            <Plus aria-hidden className="size-5" />
            Tambah pesanan
          </Link>
        )}
      </div>
    </main>
  );
}

// Filter = menyaring daftar di bawahnya: pil kecil, yang terpilih bercentang.
const chip = (selected: boolean) =>
  `hit-44 inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[0.8125rem] whitespace-nowrap transition-colors ${insetFocus} ${
    selected
      ? "border-ink bg-brand text-brand-ink font-semibold"
      : "border-line bg-ground text-ink hover:border-control"
  }`;
const count = (n: number, selected: boolean) => (
  <span
    className={`grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[0.6875rem] font-semibold tabular-nums ${selected ? "bg-ink text-ground" : "bg-field text-ink-soft"}`}
  >
    {n}
  </span>
);

/** PO beberapa tanggal: pilih tanggal antar/ambil yang dilihat, untuk semua tab. */
function DayFilter({
  days,
  day,
  counts,
  href,
}: {
  days: string[];
  day: string | null;
  /** Pesanan aktif per tanggal. */
  counts: Record<string, number>;
  href: (patch: Record<string, string | undefined>) => string;
}) {
  return (
    <nav
      aria-label="Tanggal antar/ambil"
      className={`${pad} mt-5 flex min-w-0 items-center gap-2.5`}
    >
      <span aria-hidden className="text-ink-soft shrink-0 text-sm">
        Tanggal
      </span>
      <ChipRow className="-mr-4 flex [scrollbar-width:none] gap-2 overflow-x-auto py-1.5 pr-4 md:mr-0 md:flex-wrap md:pr-0">
        <li>
          <Link
            href={href({ tanggal: undefined })}
            aria-current={!day ? "page" : undefined}
            className={chip(!day)}
          >
            {!day && <Check aria-hidden className="size-3.5" />}
            Semua
          </Link>
        </li>
        {days.map((d) => (
          <li key={d}>
            <Link
              href={href({ tanggal: d })}
              aria-current={day === d ? "page" : undefined}
              className={chip(day === d)}
            >
              {day === d && <Check aria-hidden className="size-3.5" />}
              {formatShortDate(d)}
              {count(counts[d] ?? 0, day === d)}
            </Link>
          </li>
        ))}
      </ChipRow>
    </nav>
  );
}

function Toolbar({
  base,
  filter,
  query,
  counts,
  href,
  table,
  tampil,
}: {
  base: string;
  filter: OrderFilter | null;
  query: string;
  counts: Record<OrderFilter, number>;
  href: (patch: Record<string, string | undefined>) => string;
  table: boolean;
  tampil: string | undefined;
}) {
  return (
    // Kolom cari di samping chip hanya bila kolomnya lebar (tanpa panel kuota di kanan, atau
    // layar sangat lebar); selain itu di barisnya sendiri supaya tidak sesak.
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center xl:flex-col xl:items-stretch 2xl:flex-row 2xl:items-center">
      <div className="flex min-w-0 items-center gap-3 lg:flex-1">
        <nav
          aria-label="Saring pesanan"
          className="-mx-4 flex min-w-0 flex-1 items-center gap-2.5 md:mx-0"
        >
          <span
            aria-hidden
            className="text-ink-soft shrink-0 pl-4 text-sm md:pl-0"
          >
            Saring
          </span>
          <ChipRow className="flex [scrollbar-width:none] gap-2 overflow-x-auto py-1.5 pr-4 md:pr-0 lg:flex-wrap">
            <li>
              <Link
                href={href({ q: query || undefined })}
                aria-current={!filter ? "page" : undefined}
                className={chip(!filter)}
              >
                {!filter && <Check aria-hidden className="size-3.5" />}
                Semua
              </Link>
            </li>
            {ORDER_FILTERS.filter((f) => counts[f] > 0 || f === filter).map(
              (f) => (
                <li key={f}>
                  <Link
                    href={href({ filter: f, q: query || undefined })}
                    aria-current={filter === f ? "page" : undefined}
                    className={chip(filter === f)}
                  >
                    {filter === f && <Check aria-hidden className="size-3.5" />}
                    {FILTER_LABEL[f]}
                    {count(counts[f], filter === f)}
                  </Link>
                </li>
              ),
            )}
          </ChipRow>
        </nav>
        {/* Tabel butuh lebar; di HP papan tetap satu-satunya tampilan. */}
        <div
          role="group"
          aria-label="Bentuk daftar"
          className="border-line bg-ground hidden shrink-0 items-center rounded-full border p-0.5 md:flex"
        >
          {(
            [
              [false, "Papan", LayoutGrid],
              [true, "Tabel", Table2],
            ] as const
          ).map(([isTable, label, Icon]) => (
            <Link
              key={label}
              href={href({ tampil: isTable ? "tabel" : undefined })}
              scroll={false}
              aria-current={table === isTable ? "true" : undefined}
              className={`hit-44 inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[0.8125rem] font-semibold transition-colors ${
                table === isTable
                  ? "bg-ink text-ground"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              <Icon aria-hidden className="size-4" strokeWidth={1.75} />
              {label}
            </Link>
          ))}
        </div>
      </div>
      <OrderSearch
        action={base}
        base={href({ filter: filter ?? undefined })}
        query={query}
        hidden={{
          ...(filter ? { filter } : {}),
          ...(tampil ? { tampil } : {}),
        }}
      />{" "}
    </div>
  );
}

function DonePanel({
  count,
  total,
  unpaid,
}: {
  count: number;
  total: number;
  unpaid: number;
}) {
  return (
    <section
      aria-labelledby="beres"
      className="bg-brand text-brand-ink rounded-2xl p-5 sm:p-6"
    >
      <h2 id="beres" className="text-base font-semibold">
        Semua pesanan Pre Order ini sudah selesai
      </h2>
      <p className="mt-1 text-sm">
        {count} pesanan terkirim, senilai{" "}
        <span className="tabular-nums">{formatRupiah(total)}</span>.{" "}
        {unpaid > 0
          ? `Masih ada ${formatRupiah(unpaid)} yang belum dibayar.`
          : "Semuanya sudah lunas."}
      </p>
      <Link href="/dashboard/po/baru" className={`${primaryButton} mt-4`}>
        <Plus aria-hidden className="size-4" />
        Buat Pre Order berikutnya
      </Link>
    </section>
  );
}

function Kpi({
  index,
  icon: Icon,
  label,
  value,
  note,
  money = false,
  quiet = false,
  href,
  selected = false,
}: {
  index: number;
  icon: LucideIcon;
  label: string;
  value: string;
  note: string;
  money?: boolean;
  quiet?: boolean;
  href?: string;
  selected?: boolean;
}) {
  const digits = money ? value.replace(/^Rp\s?/, "") : value;
  const body = (
    <>
      <span className="flex items-center gap-3">
        <Tile index={index}>
          <Icon className="size-[1.125rem]" strokeWidth={1.75} />
        </Tile>
        <span className="text-ink flex min-w-0 flex-1 items-center gap-1 text-sm font-semibold">
          {label}
        </span>
        {href && (
          <ChevronRight aria-hidden className="text-ink-soft size-4 shrink-0" />
        )}
      </span>
      <span
        className={`mt-4 block text-[1.75rem] leading-none font-bold tracking-[-0.02em] tabular-nums ${quiet ? "text-ink-soft" : ""}`}
      >
        {money && (
          <span className="text-ink-soft mr-1 text-lg font-semibold">Rp</span>
        )}
        {digits}
      </span>
      <span className="text-ink-soft mt-1.5 block text-[0.8125rem]">
        {note}
      </span>
    </>
  );
  const cell = `${card} block p-4 ${selected ? "ring-ink ring-2" : ""}`;
  return href ? (
    <Link
      href={href}
      scroll={false}
      aria-current={selected ? "page" : undefined}
      className={`${cell} transition-colors hover:bg-gray-50`}
    >
      {body}
    </Link>
  ) : (
    <div className={cell}>{body}</div>
  );
}

function PoStatePill({ po }: { po: DashboardPo }) {
  if (po.status === "draft") return <Pill tone="neutral">Draf</Pill>;
  if (isPoOpen(po)) return <Pill tone="positive">Buka</Pill>;
  return <Pill tone="neutral">Tutup</Pill>;
}

function StatusBoard({
  orders,
  foldFinished,
  showDate,
}: {
  orders: DashboardOrder[];
  foldFinished: boolean;
  showDate: boolean;
}) {
  const groups = STATUS_ORDER.map((status) => ({
    status,
    orders: orders.filter((o) => o.status === status),
  })).filter((g) => g.orders.length > 0);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {groups.map((group) => {
        const heading = (
          <h2
            id={`status-${group.status}`}
            className="flex items-center gap-2 text-sm font-semibold"
          >
            <span
              aria-hidden
              className={`size-2 shrink-0 rounded-full ${STATUS_DOT[group.status]}`}
            />
            {ORDER_STATUS_LABEL[group.status]}
            <span className="text-ink-soft font-normal tabular-nums">
              {group.orders.length}
            </span>
          </h2>
        );
        const hint = (
          <p className="text-ink-soft min-w-0 flex-1 truncate text-[0.8125rem]">
            {STATUS_HINT[group.status]}
          </p>
        );
        const list = (
          <ul className="@container flex flex-col gap-2">
            {group.orders.map((order) => (
              <li key={order.id} className={card}>
                <OrderCard order={order} showDate={showDate} />
              </li>
            ))}
          </ul>
        );
        const finished = group.status === "selesai" || group.status === "batal";
        if (finished && foldFinished)
          return (
            <details
              key={group.status}
              className="group"
              aria-labelledby={`status-${group.status}`}
            >
              <summary className="hover:bg-ground -mx-3 flex min-h-11 cursor-pointer list-none items-center gap-3 rounded-full px-3 [&::-webkit-details-marker]:hidden">
                {heading}
                {hint}
                <ChevronRight
                  aria-hidden
                  className="text-ink-soft size-4 shrink-0 transition-transform group-open:rotate-90"
                />
              </summary>
              <div className="mt-2">{list}</div>
            </details>
          );
        return (
          <section
            key={group.status}
            aria-labelledby={`status-${group.status}`}
          >
            <div className="mb-2 flex min-h-9 items-center gap-3">
              {heading}
              {hint}
              <BulkAction orders={group.orders} />
            </div>
            {list}
          </section>
        );
      })}
    </div>
  );
}

/** "Tandai semua …" untuk grup dengan dua pesanan atau lebih yang masih bisa maju. */
function BulkAction({ orders }: { orders: DashboardOrder[] }) {
  const nexts = orders.map((o) => nextStatus(o.status, o.fulfillment));
  if (orders.length < 2 || nexts.some((n) => !n)) return null;
  const same = nexts.every((n) => n === nexts[0]);
  return (
    <BulkAdvanceButton
      orderIds={orders.map((o) => o.id)}
      label={
        same ? `Tandai semua ${ORDER_STATUS_LABEL[nexts[0]!]}` : "Majukan semua"
      }
    />
  );
}

/** Jumlah tiap menu terhadap kuota PO: berapa yang harus dibuat, berapa lagi yang bisa dijual. */
function QuotaList({
  orders,
  menu,
  large = false,
  orderedOnly = false,
  showQuota = true,
}: {
  orders: DashboardOrder[];
  menu: QuotaLine[];
  large?: boolean;
  /** Kuota berlaku untuk seluruh PO; saat disaring per tanggal, angka kuota tidak ditampilkan. */
  showQuota?: boolean;
  /** Ringkasan hanya memuat menu yang sudah dipesan; rekap produksi memuat semuanya. */
  orderedOnly?: boolean;
}) {
  const all = quotaRecap(orders, menu);
  const rows = orderedOnly ? all.filter((r) => r.qty > 0) : all;
  if (rows.length === 0)
    return (
      <EmptyState
        plain
        level={3}
        tone={3}
        icon={ClipboardList}
        title="Belum ada yang dipesan"
      >
        Jumlah yang harus dibuat terisi sendiri begitu pesanan masuk.
      </EmptyState>
    );
  return (
    <ul className="divide-rule divide-y">
      {rows.map((r) => {
        const full = r.quota !== null && r.qty >= r.quota;
        return (
          <li key={r.name} className={large ? "py-3.5" : "py-3"}>
            <div className="flex items-baseline gap-3">
              <span
                className={`min-w-0 flex-1 ${large ? "font-semibold" : "text-sm font-medium"}`}
              >
                {r.name}
              </span>
              <span
                className={`tabular-nums ${large ? "text-2xl leading-none" : "text-lg leading-none"} ${r.qty === 0 ? "text-ink-soft" : ""}`}
              >
                {r.qty}
              </span>
            </div>
            {!showQuota ? null : r.quota !== null ? (
              <>
                <div
                  aria-hidden
                  className="bg-active mt-2 h-1.5 overflow-hidden rounded-full"
                >
                  <div
                    className={`h-full rounded-full ${full ? "bg-danger" : "bg-ink"}`}
                    style={{
                      width: `${Math.min(r.qty / Math.max(r.quota, 1), 1) * 100}%`,
                    }}
                  />
                </div>
                <p
                  className={`mt-1.5 text-[0.8125rem] tabular-nums ${full ? "text-danger font-medium" : "text-ink-soft"}`}
                >
                  {full
                    ? `Kuota ${r.quota} habis`
                    : `Kuota ${r.quota} · sisa ${r.quota - r.qty}`}
                </p>
              </>
            ) : (
              <p className="text-ink-soft mt-1 text-[0.8125rem]">Tanpa kuota</p>
            )}
            {r.addons.length > 0 && (
              <ul className="mt-2 space-y-0.5" aria-label={`Add-on ${r.name}`}>
                {r.addons.map((a) => (
                  <li
                    key={a.name}
                    className="flex items-baseline gap-3 pl-3 text-sm"
                  >
                    <span className="text-ink-soft min-w-0 flex-1">
                      + {a.name}
                    </span>
                    <span className="font-semibold tabular-nums">{a.qty}</span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function QuotaPanel({
  orders,
  menu,
  more,
  showQuota,
}: {
  orders: DashboardOrder[];
  menu: QuotaLine[];
  more: string;
  showQuota: boolean;
}) {
  return (
    <section aria-labelledby="produksi" className={`${card} px-5 pt-4 pb-1`}>
      <div className="flex items-baseline gap-2">
        <h2 id="produksi" className="flex-1 text-sm font-semibold">
          Yang harus dibuat
        </h2>
        <Link
          href={more}
          scroll={false}
          className="hit-44 text-ink-soft hover:text-ink text-sm underline-offset-2 hover:underline"
        >
          Rekap lengkap
        </Link>
      </div>
      <QuotaList
        orders={orders}
        menu={menu}
        orderedOnly
        showQuota={showQuota}
      />
    </section>
  );
}

function Recap({
  po,
  orders,
  menu,
  showQuota,
  profit,
  pro,
}: {
  po: DashboardPo;
  orders: DashboardOrder[];
  menu: QuotaLine[];
  showQuota: boolean;
  pro: boolean;
  /** Kartu laba kotor; dimuat terpisah karena butuh tabel biaya. */
  profit: React.ReactNode;
}) {
  const text = recapText(po, orders);
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
      <section aria-labelledby="rekap">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <h2 id="rekap" className="font-semibold">
              Rekap produksi
            </h2>
            <p className="text-ink-soft text-sm">
              Jumlah yang harus dibuat untuk kirim{" "}
              {formatDateChoices(po.delivery_dates)}. Pesanan batal tidak
              dihitung.
            </p>
          </div>
          <CopyButton text={text} label="Salin rekap" />
        </div>
        <div className={`${card} mt-4 px-5`}>
          <QuotaList orders={orders} menu={menu} large showQuota={showQuota} />
        </div>
      </section>
      <div className="flex flex-col gap-6 lg:mt-[3.75rem]">
        {profit}
        <ExportCard
          locked={!pro}
          href={`/dashboard/po/${po.id}/ekspor`}
          description="Semua pesanan PO ini, termasuk yang batal: ringkasan, per pesanan, dan per item."
        />
      </div>
    </div>
  );
}

const UUID = /^[0-9a-f-]{36}$/i;

/**
 * Laba kotor PO (docs/hpp.md). Tidak ikut ke teks rekap WhatsApp, yang sering diteruskan ke tim
 * dapur. Baris tanpa HPP tidak dihitung sebagai modal 0; labanya ditandai sementara.
 */
async function ProfitCard({
  owner,
  poId,
}: {
  owner: Parameters<typeof getPoProfit>[0];
  poId: string;
}) {
  const p = await getPoProfit(owner, poId);
  const missing = [
    ...p.missingProducts.map((m) => ({
      ...m,
      href: UUID.test(m.id) ? `/dashboard/menu/${m.id}` : null,
    })),
    ...p.missingAddons.map((m) => ({
      ...m,
      href: UUID.test(m.id) ? `/dashboard/menu/addon/${m.id}` : null,
    })),
  ];
  const percent =
    p.margin === null
      ? null
      : new Intl.NumberFormat("id-ID", {
          style: "percent",
          maximumFractionDigits: 0,
        }).format(p.margin);

  return (
    <section aria-labelledby="laba" className={`${card} p-4`}>
      <div className="flex items-center gap-2">
        <h2 id="laba" className="flex-1 text-sm font-semibold">
          Laba kotor
        </h2>
        {p.orders > 0 && !p.noCost && !p.complete && (
          <Pill tone="warning">Sementara</Pill>
        )}
      </div>

      {p.orders === 0 ? (
        <EmptyState
          plain
          level={3}
          tone={1}
          icon={Wallet}
          title="Belum ada pesanan"
        >
          Laba muncul begitu pesanan masuk.
        </EmptyState>
      ) : p.noCost ? (
        <EmptyState
          plain
          level={3}
          tone={1}
          icon={Calculator}
          title="Modal per porsi belum diisi"
          action={
            <Link href="/dashboard/menu" className={secondaryButton}>
              Isi modal di Menu
              <ChevronRight aria-hidden className="size-4" />
            </Link>
          }
        >
          Isi modal (HPP) tiap menu untuk melihat laba PO ini.
        </EmptyState>
      ) : (
        <>
          <p
            className={`mt-3 text-[1.75rem] leading-none font-bold tracking-[-0.02em] tabular-nums ${p.profit < 0 ? "text-danger" : ""}`}
          >
            <span className="text-ink-soft mr-1 text-lg font-semibold">
              {p.profit < 0 ? "−Rp" : "Rp"}
            </span>
            {formatRupiah(Math.abs(p.profit)).replace(/^Rp\s?/, "")}
          </p>
          <p className="text-ink-soft mt-1.5 text-[0.8125rem]">
            {percent !== null && `Margin ${percent} · `}
            {p.orders} pesanan aktif
          </p>
          <dl className="divide-rule mt-4 divide-y text-sm tabular-nums">
            <div className="flex justify-between gap-3 py-2">
              <dt className="text-ink-soft">Nilai pesanan</dt>
              <dd>{formatRupiah(p.revenue)}</dd>
            </div>
            <div className="flex justify-between gap-3 py-2">
              <dt className="text-ink-soft">Modal (HPP)</dt>
              <dd>−{formatRupiah(p.cost)}</dd>
            </div>
          </dl>
        </>
      )}

      {p.orders > 0 && !p.noCost && missing.length > 0 && (
        <div className="bg-pill-warning text-pill-warning-ink mt-3 rounded-xl p-3 text-[0.8125rem]">
          <p className="font-medium">
            Modal belum diisi, jadi belum ikut dihitung:
          </p>
          <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
            {missing.map((m) =>
              m.href ? (
                <li key={m.id}>
                  <Link
                    href={m.href}
                    className="font-semibold underline underline-offset-2"
                  >
                    {m.name}
                  </Link>
                </li>
              ) : (
                <li key={m.id} className="font-semibold">
                  {m.name}
                </li>
              ),
            )}
          </ul>
        </div>
      )}

      {p.orders > 0 && (
        <p className="text-ink-soft mt-3 text-xs">
          Ongkir tidak dihitung. Batal tidak dihitung. Hanya terlihat oleh Anda.
        </p>
      )}
    </section>
  );
}

function Deliveries({
  po,
  orders,
  chat,
}: {
  po: DashboardPo;
  orders: DashboardOrder[];
  chat: ChatContext;
}) {
  const live = orders.filter((o) => o.status !== "batal");
  const deliveries = live.filter((o) => o.fulfillment === "delivery");
  const pickups = live.filter((o) => o.fulfillment === "pickup");
  const items = (o: DashboardOrder) =>
    o.items
      .map((it) => `${lineName(it.product_name, it.addons)} ×${it.qty}`)
      .join(", ");
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-ink-soft min-w-0 flex-1 text-sm">
          Daftar untuk kurir dan pesanan yang diambil, kirim{" "}
          {formatDateChoices(po.delivery_dates)}.
        </p>
        <CopyButton
          text={deliveryText(po, orders)}
          label="Salin daftar antar"
        />
      </div>
      <div className="mt-4 grid items-start gap-6 lg:grid-cols-2">
        <section aria-labelledby="diantar">
          <h2
            id="diantar"
            className="mb-2 flex items-center gap-2 text-sm font-semibold"
          >
            <Bike aria-hidden className="text-ink-soft size-4" />
            Diantar
            <span className="text-ink-soft font-normal tabular-nums">
              {deliveries.length}
            </span>
          </h2>
          {deliveries.length === 0 ? (
            <EmptyState
              compact
              level={3}
              tone={2}
              icon={Bike}
              title="Tidak ada pesanan antar"
            >
              Pesanan yang diantar muncul di sini dengan alamat dan link Maps.
            </EmptyState>
          ) : (
            <ol className={`${card} divide-rule divide-y`}>
              {deliveries.map((o) => (
                <li key={o.id} className="p-4">
                  <p className="flex items-baseline gap-2">
                    <span className="min-w-0 flex-1 truncate font-semibold">
                      {o.customer_name}
                    </span>
                    <span className="text-ink-soft text-[0.8125rem]">
                      #{o.code}
                    </span>
                  </p>
                  <p className="mt-1 text-sm">
                    {o.address}
                    {o.address_note && (
                      <span className="text-ink-soft"> ({o.address_note})</span>
                    )}
                  </p>
                  <p className="text-ink-soft mt-0.5 text-sm">
                    {items(o)}
                    {o.time_note && ` · ${o.time_note}`}
                  </p>
                  <p className="mt-3 flex flex-wrap gap-2">
                    <a
                      href={
                        addressMapsUrl(o.address, rowPoint(o, "address")) ??
                        undefined
                      }
                      target="_blank"
                      rel="noopener"
                      className={secondaryButton}
                    >
                      <MapPin aria-hidden className="size-4" />
                      Buka Maps
                    </a>
                    <a
                      href={waLink(o.customer_wa, customerChatText(o, chat))}
                      target="_blank"
                      rel="noopener"
                      className={secondaryButton}
                    >
                      <MessageCircle aria-hidden className="size-4" />
                      Chat {displayWa(o.customer_wa)}
                      <span className="sr-only"> (tab baru)</span>
                    </a>
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>
        <section aria-labelledby="ambil">
          <h2
            id="ambil"
            className="mb-2 flex items-center gap-2 text-sm font-semibold"
          >
            <Store aria-hidden className="text-ink-soft size-4" />
            Ambil sendiri
            <span className="text-ink-soft font-normal tabular-nums">
              {pickups.length}
            </span>
          </h2>
          {pickups.length === 0 ? (
            <EmptyState
              compact
              level={3}
              tone={0}
              icon={Store}
              title="Tidak ada pesanan ambil sendiri"
            >
              Pesanan yang diambil sendiri muncul di sini.
            </EmptyState>
          ) : (
            <ol className={`${card} divide-rule divide-y`}>
              {pickups.map((o) => (
                <li key={o.id} className="flex items-center gap-3 p-4">
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2">
                      <span className="truncate font-semibold">
                        {o.customer_name}
                      </span>
                      <span className="text-ink-soft text-[0.8125rem]">
                        #{o.code}
                      </span>
                    </span>
                    <span className="text-ink-soft mt-0.5 block text-sm">
                      {items(o)}
                    </span>
                  </span>
                  <a
                    href={waLink(o.customer_wa, customerChatText(o, chat))}
                    target="_blank"
                    rel="noopener"
                    className={secondaryButton}
                  >
                    <MessageCircle aria-hidden className="size-4" />
                    Chat
                    <span className="sr-only">
                      {" "}
                      {o.customer_name} (tab baru)
                    </span>
                  </a>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}

function EmptyPo({
  storeUrl,
  open,
  poId,
}: {
  storeUrl: string;
  open: boolean;
  poId: string;
}) {
  return (
    <EmptyState
      icon={ShoppingBag}
      title="Belum ada pesanan di PO ini"
      action={
        <Link
          href={`/dashboard/pesanan/baru?po=${poId}`}
          className={secondaryButton}
        >
          <Plus aria-hidden className="size-4" />
          Catat pesanan dari chat
        </Link>
      }
    >
      {open ? (
        <>
          Pesanan dari link toko akan muncul di sini. Bagikan link ini di bio
          Instagram atau status WhatsApp:
          <span className="bg-field mt-3 flex flex-wrap items-center gap-3 rounded-xl p-3">
            <span className="text-ink min-w-0 flex-1 text-sm font-medium break-all">
              {storeUrl}
            </span>
            <CopyButton text={storeUrl} label="Salin link" />
          </span>
        </>
      ) : (
        "PO ini tidak menerima pesanan dari link toko. Pesanan dari chat bisa dicatat dengan tombol di bawah."
      )}
    </EmptyState>
  );
}
