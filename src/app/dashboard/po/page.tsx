import { Suspense } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { CopyButton } from "@/components/owner/copy-button";
import { OwnerPage, addButton } from "@/components/owner/owner-page";
import { formatShortDate, formatShortDateTime } from "@/lib/domain/format";
import {
  TIMEZONE_LABEL,
  isPoOpen,
  type StoreTimezone,
} from "@/lib/domain/schedule";
import { requireOwner } from "@/lib/owner";

export const metadata: Metadata = {
  title: "PO · Larisin",
  robots: { index: false },
};

export default function PoListPage() {
  return (
    <OwnerPage
      title="PO"
      action={
        <Link href="/dashboard/po/baru" className={addButton}>
          <Plus aria-hidden className="size-5" />
          Buat PO
        </Link>
      }
    >
      <Suspense fallback={<p className="text-ink-soft">Memuat PO…</p>}>
        <PoList />
      </Suspense>
    </OwnerPage>
  );
}

async function PoList() {
  const { supabase, store } = await requireOwner();
  if (!store) return <p>Toko belum terhubung.</p>;
  const { data } = await supabase
    .from("pre_orders")
    .select("id, title, status, closes_at, delivery_date, orders(count)")
    .eq("store_id", store.id)
    .order("created_at", { ascending: false });
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const storeUrl = `${origin}/${store.slug}`;
  const tz = TIMEZONE_LABEL[store.timezone as StoreTimezone] ?? "WIB";
  // PO yang sedang dibuka di atas, lalu tanggal kirim terbaru.
  const pos = (data ?? []).sort(
    (a, b) =>
      Number(isPoOpen(b)) - Number(isPoOpen(a)) ||
      b.delivery_date.localeCompare(a.delivery_date),
  );

  return (
    <>
      <div className="bg-field mb-6 rounded-md p-4">
        <p className="text-ink-soft text-sm">
          Link toko untuk bio Instagram dan WhatsApp. Link ini selalu membuka PO
          yang sedang dibuka.
        </p>
        <p className="mt-1 font-semibold break-all">{storeUrl}</p>
        <div className="mt-3">
          <CopyButton text={storeUrl} label="Salin link toko" />
        </div>
      </div>
      {pos.length === 0 ? (
        <p className="text-ink-soft">
          Belum ada PO. Buat PO pertama Anda, pilih menunya, lalu buka untuk
          pemesan.
        </p>
      ) : (
        <ul className="divide-line border-line divide-y border-b">
          {pos.map((po) => {
            const open = isPoOpen(po);
            const label =
              po.status === "draft"
                ? "Draf"
                : open
                  ? "Dibuka"
                  : po.status === "open"
                    ? "Lewat batas"
                    : "Ditutup";
            const dates = `Kirim ${formatShortDate(po.delivery_date)}`;
            const count = po.orders?.[0]?.count ?? 0;
            return (
              <li key={po.id} className="py-3">
                <Link href={`/dashboard/po/${po.id}`} className="block">
                  <span className="flex items-baseline gap-2">
                    <span className="min-w-0 flex-1 text-lg font-bold">
                      {po.title}
                    </span>
                    <span
                      className={`shrink-0 rounded-sm border px-1.5 text-sm font-semibold ${
                        open
                          ? "border-ink text-ink"
                          : "border-line text-ink-soft"
                      }`}
                    >
                      {label}
                    </span>
                  </span>
                  <span className="text-ink-soft mt-0.5 block text-sm">
                    {dates} · Tutup{" "}
                    {formatShortDateTime(po.closes_at, store.timezone)} {tz}
                    {count === 0 && " · Belum ada pesanan"}
                  </span>
                </Link>
                {count > 0 && (
                  <Link
                    href={`/dashboard?po=${po.id}`}
                    className="text-accent mt-1 inline-flex h-10 items-center gap-1 font-semibold underline"
                  >
                    Lihat {count} pesanan
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
