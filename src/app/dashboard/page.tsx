import { Suspense } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CalendarRange, ChevronRight, Pencil, Plus } from "lucide-react";
import { CopyButton } from "@/components/owner/copy-button";
import { OwnerPage, addButton } from "@/components/owner/owner-page";
import { PoDates } from "@/components/owner/po-dates";
import { Pill, Tile, card, textAction } from "@/components/owner/ui";
import { isPoOpen } from "@/lib/domain/schedule";
import { requireOwner } from "@/lib/owner";

export const metadata: Metadata = {
  title: "Pre Order · Larisin",
  robots: { index: false },
};

type Props = PageProps<"/dashboard">;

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
      <Suspense
        fallback={<p className="text-ink-soft text-sm">Memuat Pre Order…</p>}
      >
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
        <p className="border-control text-ink-soft rounded-2xl border border-dashed px-4 py-3 text-sm">
          Belum ada Pre Order. Buat yang pertama, pilih menunya, lalu buka untuk
          pemesan. Pesanan masuk ke Pre Order-nya masing-masing.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {pos.map((po, index) => {
            const open = isPoOpen(po);
            const label =
              po.status === "draft"
                ? "Draf"
                : open
                  ? "Dibuka"
                  : po.status === "open"
                    ? "Lewat batas"
                    : "Ditutup";
            const count = po.orders?.[0]?.count ?? 0;
            return (
              <li
                key={po.id}
                className={`${card} has-[a:first-child:hover]:shadow-lift flex items-center gap-1 pr-2 transition-shadow`}
              >
                <Link
                  href={`/dashboard/po/${po.id}`}
                  className="group flex min-w-0 flex-1 items-start gap-3.5 rounded-2xl p-4 focus-visible:[outline-offset:-2px] sm:items-center sm:gap-4"
                >
                  <Tile index={index} className="size-11">
                    <CalendarRange className="size-5" strokeWidth={1.75} />
                  </Tile>
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2 sm:flex-nowrap">
                    <div className="min-w-0 flex-1 basis-full sm:basis-auto">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-semibold">{po.title}</span>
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
      <div className="bg-sidebar text-sidebar-ink mt-6 flex flex-wrap items-center gap-4 rounded-2xl p-5 sm:p-6">
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold">Link toko</p>
          <p className="text-sidebar-soft mt-1 max-w-[52ch] text-sm">
            Untuk bio Instagram dan WhatsApp. Link ini selalu membuka PO yang
            sedang dibuka.
          </p>
          <p className="mt-2 font-medium [overflow-wrap:anywhere]">
            {storeUrl}
          </p>
        </div>
        <CopyButton
          text={storeUrl}
          label="Salin link toko"
          className="bg-brand text-brand-ink hover:bg-brand/90 inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-5 text-sm font-semibold transition-[background-color,transform] active:scale-[0.98]"
        />
      </div>
    </>
  );
}
