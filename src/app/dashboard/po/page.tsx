import { Suspense } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  CalendarPlus,
  CalendarRange,
  ChevronRight,
  ExternalLink,
  Link2,
  MessageCircle,
  Pencil,
  Plus,
} from "lucide-react";
import { LapakPoMark } from "@/components/brand-mark";
import { CopyButton } from "@/components/owner/copy-button";
import { OwnerPage, addButton } from "@/components/owner/owner-page";
import { PoDates } from "@/components/owner/po-dates";
import {
  EmptyState,
  Pill,
  Tile,
  card,
  textAction,
} from "@/components/owner/ui";
import { isPoOpen } from "@/lib/domain/schedule";
import { requireOwner } from "@/lib/owner";
import { ListSkeleton } from "@/components/owner/skeleton";

export const metadata: Metadata = {
  title: "Pre Order · Lapak PO",
  robots: { index: false },
};

type Props = PageProps<"/dashboard/po">;

/**
 * Halaman utama owner. Pesanan selalu dibuka lewat Pre Order-nya: daftar ini → papan pesanan PO.
 */
export default function PreOrderListPage({ searchParams }: Props) {
  return (
    <OwnerPage
      title="Pre Order"
      description="Pilih Pre Order untuk mengurus pesanannya."
      wide
      action={
        <Link href="/dashboard/po/baru" className={addButton}>
          <Plus aria-hidden className="size-5" />
          Buat Pre Order
        </Link>
      }
    >
      <Suspense fallback={<ListSkeleton />}>
        <PoList searchParams={searchParams} />
      </Suspense>
    </OwnerPage>
  );
}

async function PoList({ searchParams }: Pick<Props, "searchParams">) {
  const [{ supabase, store }, search] = await Promise.all([
    requireOwner(),
    searchParams,
  ]);
  if (!store) return <p>Toko belum terhubung.</p>;
  // Tautan lama: /dashboard?po=… dan ?tanggal=… dulu membuka papan pesanan di sini.
  const legacyPo = typeof search.po === "string" ? search.po : undefined;
  if (legacyPo && /^[0-9a-f-]{36}$/i.test(legacyPo))
    redirect(`/dashboard/po/${legacyPo}`);
  const { data } = await supabase
    .from("pre_orders")
    .select("id, title, status, closes_at, delivery_date, orders(count)")
    .eq("store_id", store.id)
    // Hitungan sama dengan dashboard: pesanan batal tidak dihitung.
    .neq("orders.status", "batal")
    .order("created_at", { ascending: false });
  const legacyDate =
    typeof search.tanggal === "string" ? search.tanggal : undefined;
  const dated = legacyDate && data?.find((p) => p.delivery_date === legacyDate);
  if (dated) redirect(`/dashboard/po/${dated.id}`);
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const storeUrl = `${origin}/${store.slug}`;
  // PO yang sedang dibuka di atas, lalu tanggal kirim terbaru.
  const pos = (data ?? []).sort(
    (a, b) =>
      Number(isPoOpen(b)) - Number(isPoOpen(a)) ||
      b.delivery_date.localeCompare(a.delivery_date),
  );

  return (
    <>
      {pos.length === 0 ? (
        <EmptyState
          icon={CalendarPlus}
          title="Belum ada Pre Order"
          action={
            <Link href="/dashboard/po/baru" className={addButton}>
              <Plus aria-hidden className="size-4" />
              Buat Pre Order pertama
            </Link>
          }
        >
          Pilih menu yang dijual, tentukan tanggal kirim dan batas tutup, lalu
          buka untuk pemesan. Pesanan masuk ke Pre Order-nya masing-masing.
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {pos.map((po, index) => {
            const open = isPoOpen(po);
            const label =
              po.status === "draft"
                ? "Draft"
                : open
                  ? "Buka"
                  : po.status === "open"
                    ? "Lewat batas"
                    : "Tutup";
            const count = po.orders?.[0]?.count ?? 0;
            // Yang dibuka disorot (garis lime tebal); yang sudah tutup diredam supaya daftar
            // pertama-tama menunjukkan PO yang masih berjalan. Draf tampil biasa.
            const ended = po.status !== "draft" && !open;
            return (
              <li
                key={po.id}
                className={`flex items-center gap-1 pr-2 transition-colors hover:bg-gray-50 ${
                  ended ? "border-line bg-ground rounded-2xl border" : card
                }`}
              >
                <Link
                  href={`/dashboard/po/${po.id}`}
                  className="group flex min-w-0 flex-1 items-start gap-3.5 rounded-2xl p-4 focus-visible:[outline-offset:-2px] sm:items-center sm:gap-4"
                >
                  <Tile
                    index={index}
                    className={`size-11 ${ended ? "opacity-50 grayscale" : ""}`}
                  >
                    <CalendarRange className="size-5" strokeWidth={1.75} />
                  </Tile>
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2 sm:flex-nowrap">
                    <div className="min-w-0 flex-1 basis-full sm:basis-auto">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span
                          className={`font-semibold ${ended ? "text-ink-soft" : ""}`}
                        >
                          {po.title}
                        </span>
                        {open && (
                          <span
                            aria-hidden
                            className="relative inline-flex size-2.5"
                          >
                            <span className="bg-brand absolute inline-flex size-full rounded-full opacity-75 motion-safe:animate-ping" />
                            <span className="bg-brand ring-pill-positive-ink/40 relative inline-flex size-2.5 rounded-full ring-1" />
                          </span>
                        )}
                        <Pill tone={open ? "positive" : "neutral"}>
                          {label}
                        </Pill>
                      </span>
                      <div className="mt-2">
                        <PoDates po={po} timezone={store.timezone} />
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-sm whitespace-nowrap tabular-nums ${count > 0 ? "font-semibold" : "text-ink-soft"}`}
                    >
                      {count > 0 ? `${count} pesanan` : "Belum ada pesanan"}
                      <ChevronRight
                        aria-hidden
                        className="text-ink-soft size-4 transition-transform group-hover:translate-x-0.5"
                      />
                    </span>
                  </div>
                </Link>
                <Link
                  href={`/dashboard/po/${po.id}/ubah`}
                  aria-label={`Ubah ${po.title}`}
                  className={`${textAction} min-w-11 justify-center`}
                >
                  <Pencil aria-hidden className="size-3.5" />
                  <span className="hidden sm:inline">Ubah</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <StoreLinkCard
        url={storeUrl}
        storeName={store.name}
        openPo={openPoLabel(pos.filter((po) => isPoOpen(po)))}
      />
    </>
  );
}

/** Ringkasan PO yang dibuka untuk kartu link toko: judulnya, atau jumlahnya bila lebih dari satu. */
function openPoLabel(open: { title: string }[]): string | null {
  if (open.length === 0) return null;
  return open.length === 1 ? open[0].title : `${open.length} PO`;
}

/**
 * Link toko untuk bio dan chat. Kartu navy seperti panel dashboard: apa yang terbuka sekarang
 * lewat link ini, link-nya sebagai kolom alamat (nama toko yang ditonjolkan), lalu salin, bagikan
 * dan buka. Label PO dari tanda Lapak PO menjadi motif di pojok.
 */
function StoreLinkCard({
  url,
  storeName,
  openPo,
}: {
  url: string;
  storeName: string;
  openPo: string | null;
}) {
  const { host, pathname } = new URL(url);
  const share = `https://wa.me/?text=${encodeURIComponent(
    `Pesan ${storeName} lewat link ini: ${url}`,
  )}`;
  return (
    <section
      aria-labelledby="link-toko"
      className="bg-sidebar text-sidebar-ink relative mt-6 overflow-hidden rounded-3xl p-5 sm:p-7"
    >
      {/* Tanda Lapak PO besar, menyembul di pojok seperti stiker di kemasan pesanan. */}
      <LapakPoMark className="text-brand pointer-events-none absolute -right-3 -bottom-16 hidden size-52 md:block" />

      <div className="relative md:max-w-[calc(100%-12rem)]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="bg-brand text-brand-ink grid size-10 shrink-0 place-items-center rounded-xl">
            <Link2 aria-hidden className="size-5" strokeWidth={2} />
          </span>
          <h2 id="link-toko" className="text-lg font-bold">
            Link toko
          </h2>
          <span
            className={`bg-sidebar-hover ml-auto inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[0.8125rem] font-medium ${openPo ? "" : "text-sidebar-soft"}`}
          >
            <span
              aria-hidden
              className={`size-2 shrink-0 rounded-full ${openPo ? "bg-brand" : "bg-sidebar-soft"}`}
            />
            {openPo ? (
              <span>
                Sekarang membuka{" "}
                <strong className="font-semibold">{openPo}</strong>
              </span>
            ) : (
              "Belum ada PO dibuka, pemesan melihat info toko"
            )}
          </span>
        </div>
        <p className="text-sidebar-soft mt-3 max-w-[56ch] text-sm">
          Pasang di bio Instagram dan status WhatsApp. Link ini selalu membuka
          PO yang sedang dibuka, jadi tidak perlu diganti setiap PO baru.
        </p>

        <p className="bg-sidebar-hover ring-sidebar-hover mt-5 flex min-h-12 items-center rounded-2xl px-4 py-2.5 text-base [overflow-wrap:anywhere] ring-1">
          <span className="text-sidebar-soft">{host}</span>
          <span className="text-brand font-semibold">{pathname}</span>
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <CopyButton
            text={url}
            label="Salin link"
            className="bg-brand text-brand-ink hover:bg-brand/90 inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-5 text-sm font-semibold transition-[background-color,transform] active:scale-[0.98]"
          />
          <a
            href={share}
            target="_blank"
            rel="noopener"
            className="border-sidebar-edge hover:bg-sidebar-hover inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors"
          >
            <MessageCircle aria-hidden className="size-4" />
            Bagikan ke WhatsApp
            <span className="sr-only"> (tab baru)</span>
          </a>
          <a
            href={url}
            target="_blank"
            rel="noopener"
            className="text-sidebar-soft hover:text-sidebar-ink hover:bg-sidebar-hover inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors"
          >
            <ExternalLink aria-hidden className="size-4" />
            Buka toko
            <span className="sr-only"> (tab baru)</span>
          </a>
        </div>
      </div>
    </section>
  );
}
