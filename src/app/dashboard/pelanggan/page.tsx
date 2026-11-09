import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ChevronRight, Search, Users } from "lucide-react";
import { OwnerPage } from "@/components/owner/owner-page";
import { ListSkeleton } from "@/components/owner/skeleton";
import {
  EmptyState,
  Pill,
  Tile,
  card,
  secondaryButton,
  textAction,
} from "@/components/owner/ui";
import { CUSTOMER_LIST_LIMIT, escapeLike } from "@/lib/domain/customers";
import { formatOrderDate } from "@/lib/domain/format";
import { displayWa, waSearchKey } from "@/lib/domain/whatsapp";
import { requireOwner } from "@/lib/owner";

export const metadata: Metadata = {
  title: "Pelanggan · Lapak PO",
  robots: { index: false },
};

type Props = PageProps<"/dashboard/pelanggan">;

/** Pelanggan toko: terisi otomatis dari pesanan, bisa dicari dan diperbaiki datanya. */
export default function CustomersPage({ searchParams }: Props) {
  return (
    <OwnerPage
      title="Pelanggan"
      description="Terisi otomatis dari pesanan. Perbaiki nama, alamat, atau beri catatan di sini."
      wide
    >
      <Suspense fallback={<ListSkeleton grid />}>
        <CustomerList searchParams={searchParams} />
      </Suspense>
    </OwnerPage>
  );
}

async function CustomerList({ searchParams }: Pick<Props, "searchParams">) {
  const { q: raw } = await searchParams;
  const q = (typeof raw === "string" ? raw : "").trim().slice(0, 60);
  const { supabase, store } = await requireOwner();
  if (!store) return <p>Toko belum terhubung.</p>;

  let query = supabase
    .from("customer_summaries")
    .select("id, name, wa, order_count, last_order_at")
    .eq("store_id", store.id)
    .order("last_order_at", { ascending: false, nullsFirst: false })
    .order("name")
    .limit(CUSTOMER_LIST_LIMIT);
  if (q) {
    // Angka dicari sebagai awalan nomor (0812…, +62 812… sama saja); selain itu sebagai nama.
    const key = waSearchKey(q);
    query = key
      ? query.like("wa", `${key}%`)
      : query.ilike("name", `%${escapeLike(q)}%`);
  }
  const { data, error } = await query;
  if (error)
    return (
      <p role="alert" className="text-danger font-medium">
        Daftar pelanggan gagal dimuat. Muat ulang halaman ini; kalau masih
        gagal, coba lagi sebentar lagi.
      </p>
    );

  const rows = (data ?? []).flatMap((c) =>
    c.id && c.name && c.wa
      ? [
          {
            id: c.id,
            name: c.name,
            wa: c.wa,
            orders: c.order_count ?? 0,
            last: c.last_order_at,
          },
        ]
      : [],
  );

  return (
    <>
      {(q || rows.length > 0) && (
        <form role="search" className="mb-5 flex max-w-xl gap-2">
          <div className="relative min-w-0 flex-1">
            <Search
              aria-hidden
              className="text-ink-soft pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2"
            />
            <input
              type="search"
              name="q"
              defaultValue={q}
              enterKeyHint="search"
              aria-label="Cari pelanggan"
              placeholder="Nama atau nomor"
              autoComplete="off"
              className="bg-ground placeholder:text-ink-soft border-control focus:border-ink focus:ring-ink/10 h-11 w-full rounded-full border pr-4 pl-10 text-base focus:ring-3 focus:outline-none sm:text-sm"
            />
          </div>
          <button type="submit" className={secondaryButton}>
            Cari
          </button>
        </form>
      )}
      {rows.length === 0 ? (
        q ? (
          <EmptyState icon={Users} title="Tidak ada pelanggan yang cocok">
            Tidak ada nama atau nomor yang diawali “{q}”.{" "}
            <Link
              href="/dashboard/pelanggan"
              className={`${textAction} -ml-3 inline-flex`}
            >
              Tampilkan semua pelanggan
            </Link>
          </EmptyState>
        ) : (
          <EmptyState icon={Users} title="Belum ada pelanggan">
            Pelanggan muncul di sini otomatis setelah ada pesanan, baik dari
            link toko maupun yang Anda catat sendiri.
          </EmptyState>
        )
      ) : (
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
          {rows.map((c, index) => {
            // Di kartu sempit (HP 320px) hitungan dan tanggal turun ke bawah nomor.
            const meta = (
              <>
                <Pill tone={c.orders > 1 ? "positive" : "neutral"}>
                  {c.orders} pesanan
                </Pill>
                <span className="text-ink-soft text-[0.8125rem]">
                  {c.last
                    ? formatOrderDate(c.last, store.timezone)
                    : "Belum ada"}
                </span>
              </>
            );
            return (
              <li
                key={c.id}
                className={`${card} has-[a:hover]:shadow-lift @container`}
              >
                <Link
                  href={`/dashboard/pelanggan/${c.id}`}
                  className="group flex items-center gap-3.5 rounded-2xl p-4 focus-visible:[outline-offset:-2px]"
                >
                  <Tile index={index} className="size-11 text-sm font-semibold">
                    {c.name.slice(0, 2)}
                  </Tile>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">
                      {c.name}
                    </span>
                    <span className="text-ink-soft block text-sm whitespace-nowrap tabular-nums">
                      {displayWa(c.wa)}
                    </span>
                    <span className="mt-1.5 flex items-center gap-2 @xs:hidden">
                      {meta}
                    </span>
                  </span>
                  <span className="hidden flex-col items-end gap-1 text-right @xs:flex">
                    {meta}
                  </span>
                  <ChevronRight
                    aria-hidden
                    className="text-ink-soft size-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {rows.length === CUSTOMER_LIST_LIMIT && (
        <p className="text-ink-soft mt-4 text-sm">
          Menampilkan {CUSTOMER_LIST_LIMIT} pelanggan teratas. Cari nama atau
          nomor untuk menemukan yang lain.
        </p>
      )}
    </>
  );
}
