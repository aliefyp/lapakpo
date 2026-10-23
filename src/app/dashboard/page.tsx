import { Suspense } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import type { Metadata } from "next";
import { LogOut, MapPin, MessageCircle, Plus } from "lucide-react";
import { Attribution } from "@/components/attribution";
import { CopyButton } from "@/components/owner/copy-button";
import { OrderCard } from "@/components/owner/order-card";
import {
  formatRupiah,
  formatShortDate,
  formatShortDateTime,
} from "@/lib/domain/format";
import {
  daySummary,
  deliveryText,
  mapsSearchUrl,
  productionRecap,
  recapText,
} from "@/lib/domain/kitchen";
import {
  TIMEZONE_LABEL,
  addDays,
  isPoOpen,
  type StoreTimezone,
} from "@/lib/domain/schedule";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/domain/status";
import { displayWa, waLink } from "@/lib/domain/whatsapp";
import {
  getDashboard,
  requireOwner,
  type DashboardOrder,
  type DashboardPo,
} from "@/lib/owner";
import { signOut } from "../masuk/actions";

export const metadata: Metadata = {
  title: "Pesanan · Larisin",
  robots: { index: false },
};

type Props = PageProps<"/dashboard">;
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

const STATUS_ORDER: OrderStatus[] = [
  "baru",
  "dikonfirmasi",
  "diproses",
  "siap",
  "dikirim",
  "selesai",
  "batal",
];

export default function DashboardPage({ searchParams }: Props) {
  return (
    <div className="bg-ground text-ink flex min-h-dvh flex-col">
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
      <Attribution />
    </div>
  );
}

async function Dashboard({ searchParams }: Pick<Props, "searchParams">) {
  const params = await searchParams;
  const pick = (key: string) =>
    typeof params[key] === "string" ? (params[key] as string) : undefined;
  const owner = await requireOwner();
  if (!owner.store) {
    return (
      <main className="mx-auto max-w-lg px-4 py-10">
        <h1 className="text-3xl font-extrabold [font-stretch:75%]">
          Toko belum terhubung
        </h1>
        <p className="text-ink-soft mt-2">
          Akun ini belum punya toko. Hubungi tim bitbaki.com untuk menghubungkan
          toko Anda.
        </p>
        <form action={signOut} className="mt-6">
          <button className="text-accent font-semibold underline">
            Keluar
          </button>
        </form>
      </main>
    );
  }

  const { store } = owner;
  const h = await headers();
  const storeUrl = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}/${store.slug}`;
  const data = await getDashboard(
    { supabase: owner.supabase, store },
    { poId: pick("po"), date: pick("tanggal") },
  );
  const tab: Tab =
    pick("tab") === "rekap"
      ? "rekap"
      : pick("tab") === "antar"
        ? "antar"
        : "pesanan";
  const href = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    const merged = { po: data.po?.id, tab, ...patch };
    for (const [k, v] of Object.entries(merged))
      if (v && !(k === "tab" && v === "pesanan")) next.set(k, v);
    return `/dashboard?${next}`;
  };
  const header = (
    <header className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-3">
      <p className="min-w-0 flex-1 truncate text-lg font-bold">{store.name}</p>
      <Link
        href={`/${store.slug}`}
        className="text-ink-soft hover:bg-field inline-flex h-10 items-center rounded-full px-3 text-sm font-semibold underline"
      >
        Lihat toko
      </Link>
      <form action={signOut}>
        <button
          type="submit"
          className="text-ink-soft hover:bg-field inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold"
        >
          <LogOut aria-hidden className="size-4" />
          Keluar
        </button>
      </form>
    </header>
  );

  const { po } = data;
  if (!po) {
    return (
      <>
        {header}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-10">
          <h1 className="text-3xl leading-none font-extrabold uppercase [font-stretch:75%]">
            Belum ada PO
          </h1>
          <p className="text-ink-soft mt-2 max-w-lg">
            Pesanan dikelompokkan per PO. Buat PO, pilih menunya, lalu buka
            supaya pemesan bisa memesan lewat link toko.
          </p>
          <Link
            href="/dashboard/po/baru"
            className="bg-accent text-accent-ink mt-5 inline-flex h-11 items-center gap-1.5 rounded-md px-4 font-bold"
          >
            <Plus aria-hidden className="size-5" />
            Buat PO
          </Link>
        </main>
      </>
    );
  }

  const summary = daySummary(data.orders);
  const tz = TIMEZONE_LABEL[store.timezone as StoreTimezone] ?? "WIB";
  const open = isPoOpen(po);
  const dayLabel = (date: string) =>
    date === data.today
      ? "hari ini"
      : date === addDays(data.today, 1)
        ? "besok"
        : formatShortDate(date);
  const state =
    po.status === "draft"
      ? "Draf"
      : open
        ? `Dibuka sampai ${formatShortDateTime(po.closes_at, store.timezone)} ${tz}`
        : "Ditutup";

  return (
    <>
      {header}

      {data.preOrders.length > 1 && (
        <nav aria-label="PO" className="mx-auto w-full max-w-6xl">
          <ul className="flex min-w-0 snap-x scroll-px-4 [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-3">
            {data.preOrders.map((p) => (
              <li key={p.id} className="snap-start">
                <PoChip
                  po={p}
                  selected={p.id === po.id}
                  href={href({ po: p.id })}
                  dayLabel={dayLabel(p.delivery_date)}
                />
              </li>
            ))}
            <li aria-hidden className="w-2 shrink-0" />
          </ul>
        </nav>
      )}

      <section className="bg-banner text-banner-ink py-5">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <h1 className="text-[2.75rem] leading-[0.95] font-extrabold tracking-tight text-balance uppercase [font-stretch:75%]">
              {po.title}
            </h1>
            <p className="mt-3 leading-snug font-medium">
              <span className="whitespace-nowrap">
                Kirim {dayLabel(po.delivery_date)}
              </span>{" "}
              <span className="whitespace-nowrap">· {state}</span>
            </p>
            <p className="mt-1 font-medium">
              {summary.count} pesanan · {summary.delivery} antar ·{" "}
              {summary.pickup} ambil ·{" "}
              <span className="tabular-nums">
                {formatRupiah(summary.total)}
              </span>
            </p>
          </div>
          <Link
            href={`/dashboard/pesanan/baru?po=${po.id}`}
            className="bg-banner-ink text-banner inline-flex h-11 items-center justify-center gap-1.5 self-start rounded-md px-4 font-bold sm:self-auto"
          >
            <Plus aria-hidden className="size-5" />
            Tambah pesanan
          </Link>
        </div>
      </section>

      <div className="border-line bg-ground sticky top-0 z-10 border-b">
        <nav
          aria-label="Tampilan"
          className="mx-auto grid max-w-6xl grid-cols-3 gap-1 px-4 py-2 md:grid-cols-[repeat(3,minmax(9rem,max-content))]"
        >
          {(
            [
              ["pesanan", "Pesanan"],
              ["rekap", "Rekap produksi"],
              ["antar", "Antar & ambil"],
            ] as const
          ).map(([key, label]) => (
            <Link
              key={key}
              aria-current={tab === key ? "page" : undefined}
              href={href({ tab: key })}
              scroll={false}
              className={`flex h-11 items-center justify-center rounded-md px-2 text-center text-sm leading-tight font-semibold ${
                tab === key
                  ? "bg-ink text-ground"
                  : "text-ink-soft hover:bg-field"
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4 pb-10">
        {data.orders.length === 0 ? (
          <EmptyPo storeUrl={storeUrl} open={open} />
        ) : tab === "pesanan" ? (
          <StatusBoard orders={data.orders} />
        ) : tab === "rekap" ? (
          <Recap po={po} orders={data.orders} />
        ) : (
          <Deliveries po={po} orders={data.orders} />
        )}
      </main>
    </>
  );
}

function StatusBoard({ orders }: { orders: DashboardOrder[] }) {
  const groups = STATUS_ORDER.map((status) => ({
    status,
    orders: orders.filter((o) => o.status === status),
  })).filter((g) => g.orders.length > 0);

  return (
    <div className="flex flex-col gap-8 md:grid md:grid-cols-2 md:items-start md:gap-x-4 md:gap-y-8 lg:grid-cols-3">
      {groups.map((group) => (
        <section key={group.status} aria-labelledby={`status-${group.status}`}>
          <h2
            id={`status-${group.status}`}
            className="mb-3 flex items-baseline gap-2 text-xl font-extrabold uppercase [font-stretch:75%]"
          >
            <span
              aria-hidden
              className={`size-3 shrink-0 self-center rounded-full ${STATUS_DOT[group.status]}`}
            />
            {ORDER_STATUS_LABEL[group.status]}
            <span className="text-ink-soft text-base font-semibold tabular-nums">
              {group.orders.length}
            </span>
          </h2>
          <ul className="flex flex-col gap-3">
            {group.orders.map((order) => (
              <li key={order.id}>
                <OrderCard order={order} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function PoChip({
  po,
  selected,
  href,
  dayLabel,
}: {
  po: DashboardPo;
  selected: boolean;
  href: string;
  dayLabel: string;
}) {
  return (
    <Link
      href={href}
      aria-current={selected ? "page" : undefined}
      className={`flex h-14 max-w-48 min-w-28 flex-col justify-center rounded-md px-3 leading-tight ${
        selected ? "bg-ink text-ground" : "bg-field text-ink"
      }`}
    >
      <span className="text-xs whitespace-nowrap">
        Kirim {dayLabel}
        {isPoOpen(po) && " · Dibuka"}
      </span>
      <span className="truncate font-bold [font-stretch:87.5%]">
        {po.title}
      </span>
    </Link>
  );
}

function Recap({ po, orders }: { po: DashboardPo; orders: DashboardOrder[] }) {
  const recap = productionRecap(orders);
  return (
    <div className="max-w-lg">
      <ul className="divide-line border-line divide-y border-b">
        {recap.map((r) => (
          <li key={r.name} className="flex items-baseline gap-3 py-3">
            <span className="min-w-0 flex-1 text-lg font-bold [font-stretch:87.5%]">
              {r.name}
            </span>
            <span className="text-3xl leading-none font-extrabold [font-stretch:75%] tabular-nums">
              {r.qty}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-ink-soft mt-2 text-sm">
        Pesanan batal tidak dihitung.
      </p>
      <div className="mt-4">
        <CopyButton text={recapText(po, orders)} label="Salin rekap" />
      </div>
    </div>
  );
}

function Deliveries({
  po,
  orders,
}: {
  po: DashboardPo;
  orders: DashboardOrder[];
}) {
  const live = orders.filter((o) => o.status !== "batal");
  const deliveries = live.filter((o) => o.fulfillment === "delivery");
  const pickups = live.filter((o) => o.fulfillment === "pickup");
  return (
    <div className="max-w-lg">
      <CopyButton text={deliveryText(po, orders)} label="Salin daftar antar" />
      <h2 className="mt-6 text-xl font-extrabold uppercase [font-stretch:75%]">
        Diantar ({deliveries.length})
      </h2>
      {deliveries.length === 0 && (
        <p className="text-ink-soft mt-2">Tidak ada pesanan antar.</p>
      )}
      <ol className="divide-line border-line mt-2 divide-y border-b">
        {deliveries.map((o, i) => (
          <li key={o.id} className="py-3">
            <p className="font-bold">
              {i + 1}. {o.customer_name}{" "}
              <span className="text-ink-soft font-normal">#{o.code}</span>
            </p>
            <p className="mt-0.5">
              {o.address}
              {o.address_note && (
                <span className="text-ink-soft"> ({o.address_note})</span>
              )}
            </p>
            <p className="text-ink-soft mt-0.5 text-sm">
              {o.items.map((it) => `${it.product_name} ×${it.qty}`).join(", ")}
              {o.time_note && ` · ${o.time_note}`}
            </p>
            <p className="mt-2 flex flex-wrap gap-2">
              <a
                href={mapsSearchUrl(o.address ?? "")}
                target="_blank"
                rel="noopener"
                className={outlineButton}
              >
                <MapPin aria-hidden className="size-4" />
                Buka Maps
              </a>
              <a href={waLink(o.customer_wa)} className={outlineButton}>
                <MessageCircle aria-hidden className="size-4" />
                Chat {displayWa(o.customer_wa)}
              </a>
            </p>
          </li>
        ))}
      </ol>
      <h2 className="mt-8 text-xl font-extrabold uppercase [font-stretch:75%]">
        Ambil sendiri ({pickups.length})
      </h2>
      {pickups.length === 0 && (
        <p className="text-ink-soft mt-2">Tidak ada pesanan ambil sendiri.</p>
      )}
      <ol className="divide-line border-line mt-2 divide-y border-b">
        {pickups.map((o, i) => (
          <li key={o.id} className="flex items-center gap-3 py-3">
            <span className="min-w-0 flex-1">
              <span className="font-bold">
                {i + 1}. {o.customer_name}
              </span>{" "}
              <span className="text-ink-soft">#{o.code}</span>
              <span className="text-ink-soft block text-sm">
                {o.items
                  .map((it) => `${it.product_name} ×${it.qty}`)
                  .join(", ")}
              </span>
            </span>
            <a href={waLink(o.customer_wa)} className={outlineButton}>
              <MessageCircle aria-hidden className="size-4" />
              Chat
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}

function EmptyPo({ storeUrl, open }: { storeUrl: string; open: boolean }) {
  return (
    <div className="max-w-lg py-6">
      <p className="text-xl font-bold">Belum ada pesanan di PO ini.</p>
      {open ? (
        <>
          <p className="text-ink-soft mt-2">
            Pesanan dari link toko akan muncul di sini. Bagikan link toko di bio
            Instagram atau status WhatsApp:
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-3">
            <span className="font-semibold break-all">{storeUrl}</span>
            <CopyButton text={storeUrl} label="Salin link" />
          </p>
        </>
      ) : (
        <p className="text-ink-soft mt-2">
          PO ini tidak menerima pesanan dari link toko. Pesanan dari chat bisa
          dicatat lewat Tambah pesanan.
        </p>
      )}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-6xl animate-pulse"
      aria-busy="true"
      aria-label="Memuat"
    >
      <div className="h-16 px-4 py-3">
        <div className="bg-ink/10 h-6 w-40 rounded" />
      </div>
      <div className="flex gap-2 px-4 pb-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="bg-ink/10 h-14 w-16 rounded-md" />
        ))}
      </div>
      <div className="bg-ink/10 h-32" />
    </div>
  );
}

const outlineButton =
  "inline-flex h-11 items-center gap-1.5 rounded-md border-2 border-accent px-3 text-sm font-bold text-accent";
