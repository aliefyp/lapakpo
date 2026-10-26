import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { OwnerPage, addButton } from "@/components/owner/owner-page";
import { ConfirmButton } from "@/components/owner/confirm-button";
import { Pill, Tile, card, textAction } from "@/components/owner/ui";
import { formatRupiah } from "@/lib/domain/format";
import { requireOwner } from "@/lib/owner";
import { storagePublicUrl } from "@/lib/supabase/public";
import { setProductActive } from "./actions";

export const metadata: Metadata = {
  title: "Menu · Larisin",
  robots: { index: false },
};

export default function MenuPage() {
  return (
    <OwnerPage
      title="Menu"
      description="Menu yang biasa Anda jual. Harga dan kuota diatur lagi di setiap PO."
      wide
      action={
        <Link href="/dashboard/menu/baru" className={addButton}>
          <Plus aria-hidden className="size-5" />
          Tambah menu
        </Link>
      }
    >
      <Suspense
        fallback={<p className="text-ink-soft text-sm">Memuat menu…</p>}
      >
        <ProductList />
      </Suspense>
    </OwnerPage>
  );
}

async function ProductList() {
  const { supabase, store } = await requireOwner();
  if (!store) return <p>Toko belum terhubung.</p>;
  const { data } = await supabase
    .from("products")
    .select("id, name, description, base_price, photo_path, is_active")
    .eq("store_id", store.id)
    .order("is_active", { ascending: false })
    .order("sort")
    .order("name");
  const products = data ?? [];
  if (products.length === 0) {
    return (
      <p className="border-control text-ink-soft rounded-2xl border border-dashed px-4 py-3 text-sm">
        Belum ada menu. Tambahkan menu yang biasa Anda jual; nanti tinggal
        dipilih saat membuat PO.
      </p>
    );
  }
  return (
    <ul className="grid gap-3 lg:grid-cols-2">
      {products.map((p, index) => {
        const photo = storagePublicUrl(p.photo_path);
        return (
          <li
            key={p.id}
            className={`${card} flex items-center gap-3 p-3 sm:gap-4`}
          >
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element -- foto dari Supabase Storage
              <img
                src={photo}
                alt=""
                loading="lazy"
                decoding="async"
                className={`size-14 shrink-0 rounded-xl object-cover ${p.is_active ? "" : "opacity-50"}`}
              />
            ) : (
              <Tile
                index={index}
                className={`size-14 text-lg font-bold ${p.is_active ? "" : "opacity-50"}`}
              >
                {p.name.trim().slice(0, 2)}
              </Tile>
            )}
            <Link
              href={`/dashboard/menu/${p.id}`}
              className="group min-w-0 flex-1"
            >
              <span
                className={`flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold group-hover:underline ${p.is_active ? "" : "text-ink-soft"}`}
              >
                {p.name}
                {!p.is_active && <Pill tone="neutral">Nonaktif</Pill>}
              </span>
              <span className="text-ink-soft mt-0.5 block text-sm tabular-nums">
                {formatRupiah(p.base_price)}
              </span>
            </Link>
            {p.is_active ? (
              <ConfirmButton
                action={setProductActive.bind(null, p.id, false)}
                label="Nonaktifkan"
                question="Sembunyikan dari pemesan?"
                confirmLabel="Ya"
                stack
                className={textAction}
              />
            ) : (
              <form action={setProductActive.bind(null, p.id, true)}>
                <button type="submit" className={textAction}>
                  Aktifkan
                </button>
              </form>
            )}
          </li>
        );
      })}
    </ul>
  );
}
