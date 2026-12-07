import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  CalendarPlus,
  CalendarRange,
  ChevronRight,
  Pencil,
  Plus,
} from "lucide-react";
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
    .select(
      "id, title, status, closes_at, delivery_date, delivery_dates, orders(count)",
    )
    .eq("store_id", store.id)
    // Hitungan sama dengan dashboard: pesanan batal tidak dihitung.
    .neq("orders.status", "batal")
    .order("created_at", { ascending: false });
  const legacyDate =
    typeof search.tanggal === "string" ? search.tanggal : undefined;
  const dated = legacyDate && data?.find((p) => p.delivery_date === legacyDate);
  if (dated) redirect(`/dashboard/po/${dated.id}`);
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
    </>
  );
}
