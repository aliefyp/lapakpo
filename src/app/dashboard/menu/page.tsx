import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { OwnerPage, addButton } from "@/components/owner/owner-page";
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
      action={
        <Link href="/dashboard/menu/baru" className={addButton}>
          <Plus aria-hidden className="size-5" />
          Tambah menu
        </Link>
      }
    >
      <Suspense fallback={<p className="text-ink-soft">Memuat menu…</p>}>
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
      <p className="text-ink-soft">
        Belum ada menu. Tambahkan menu yang biasa Anda jual; nanti tinggal
        dipilih saat membuat PO.
      </p>
    );
  }
  return (
    <ul className="divide-line border-line divide-y border-b">
      {products.map((p) => {
        const photo = storagePublicUrl(p.photo_path);
        return (
          <li
            key={p.id}
            className={`flex items-center gap-3 py-3 ${p.is_active ? "" : "text-ink-soft"}`}
          >
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element -- foto dari Supabase Storage
              <img
                src={photo}
                alt=""
                className="size-14 shrink-0 rounded-md object-cover"
              />
            ) : (
              <span
                aria-hidden
                className="bg-field size-14 shrink-0 rounded-md"
              />
            )}
            <Link href={`/dashboard/menu/${p.id}`} className="min-w-0 flex-1">
              <span className="block font-bold">{p.name}</span>
              <span className="text-ink-soft block text-sm tabular-nums">
                {formatRupiah(p.base_price)}
                {!p.is_active && " · nonaktif"}
              </span>
            </Link>
            <form action={setProductActive.bind(null, p.id, !p.is_active)}>
              <button
                type="submit"
                className="text-ink-soft hover:bg-field inline-flex h-10 items-center rounded-md px-2 text-sm font-semibold"
              >
                {p.is_active ? "Nonaktifkan" : "Aktifkan"}
              </button>
            </form>
          </li>
        );
      })}
    </ul>
  );
}
