import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { CirclePlus, Package, Plus } from "lucide-react";
import { OwnerPage, addButton } from "@/components/owner/owner-page";
import { ConfirmButton } from "@/components/owner/confirm-button";
import { Pill, Tile, card, textAction } from "@/components/owner/ui";
import { ViewTabs } from "@/components/owner/view-tabs";
import { formatRupiah } from "@/lib/domain/format";
import { requireOwner } from "@/lib/owner";
import { storagePublicUrl } from "@/lib/supabase/public";
import { setAddonActive, setProductActive } from "./actions";

export const metadata: Metadata = {
  title: "Menu · Larisin",
  robots: { index: false },
};

type Props = PageProps<"/dashboard/menu">;
type Tab = "menu" | "addon";

/** Menu dan add-on toko. Add-on dibuat sekali di sini lalu dipasang ke menu mana saja. */
export default function MenuPage({ searchParams }: Props) {
  return (
    <OwnerPage
      title="Menu"
      description="Menu dan tambahan yang biasa Anda jual. Harga menu dan kuota diatur lagi di setiap PO."
      wide
      action={
        <Suspense fallback={null}>
          <AddAction searchParams={searchParams} />
        </Suspense>
      }
    >
      <Suspense fallback={null}>
        <MenuTabs searchParams={searchParams} />
      </Suspense>
    </OwnerPage>
  );
}

async function currentTab(searchParams: Props["searchParams"]): Promise<Tab> {
  return (await searchParams).tab === "addon" ? "addon" : "menu";
}

async function AddAction({ searchParams }: Pick<Props, "searchParams">) {
  const addon = (await currentTab(searchParams)) === "addon";
  return (
    <Link
      href={addon ? "/dashboard/menu/addon/baru" : "/dashboard/menu/baru"}
      className={addButton}
    >
      <Plus aria-hidden className="size-5" />
      {addon ? "Tambah add-on" : "Tambah menu"}
    </Link>
  );
}

async function MenuTabs({ searchParams }: Pick<Props, "searchParams">) {
  const tab = await currentTab(searchParams);
  return (
    <>
      <ViewTabs
        label="Katalog"
        className="mb-5"
        items={[
          {
            key: "menu",
            label: "Menu",
            icon: Package,
            href: "/dashboard/menu",
            current: tab === "menu",
          },
          {
            key: "addon",
            label: "Add-on",
            icon: CirclePlus,
            href: "/dashboard/menu?tab=addon",
            current: tab === "addon",
          },
        ]}
      />
      <Suspense fallback={<p className="text-ink-soft text-sm">Memuat…</p>}>
        {tab === "addon" ? <AddonList /> : <ProductList />}
      </Suspense>
    </>
  );
}

async function AddonList() {
  const { supabase, store } = await requireOwner();
  if (!store) return <p>Toko belum terhubung.</p>;
  const { data, error } = await supabase
    .from("addons")
    .select("id, name, price, is_active, product_addons(products(name))")
    .eq("store_id", store.id)
    .order("is_active", { ascending: false })
    .order("sort")
    .order("name");
  if (error) return <LoadError what="add-on" error={error} />;
  const addons = data ?? [];
  if (addons.length === 0) {
    return (
      <p className="border-control text-ink-soft rounded-2xl border border-dashed px-4 py-3 text-sm">
        Belum ada add-on. Buat tambahan seperti mentai atau ekstra keju, lalu
        pilih menu yang bisa memakainya.
      </p>
    );
  }
  return (
    <ul className="grid gap-3 lg:grid-cols-2">
      {addons.map((a, index) => {
        const menus = a.product_addons
          .map((pa) => pa.products?.name)
          .filter((n): n is string => Boolean(n));
        return (
          <li
            key={a.id}
            className={`${card} flex items-center gap-3 p-3 sm:gap-4`}
          >
            <Tile
              index={index + 1}
              className={`size-14 ${a.is_active ? "" : "opacity-50"}`}
            >
              <CirclePlus className="size-6" strokeWidth={1.75} />
            </Tile>
            <Link
              href={`/dashboard/menu/addon/${a.id}`}
              className="group min-w-0 flex-1"
            >
              <span
                className={`flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold group-hover:underline ${a.is_active ? "" : "text-ink-soft"}`}
              >
                {a.name}
                {!a.is_active && <Pill tone="neutral">Nonaktif</Pill>}
              </span>
              <span className="text-ink-soft mt-0.5 block text-sm tabular-nums">
                {a.price > 0 ? `+${formatRupiah(a.price)}` : "Gratis"}
              </span>
              <span
                className={`mt-0.5 block text-[0.8125rem] ${menus.length ? "text-ink-soft" : "text-pill-warning-ink"}`}
              >
                {menus.length
                  ? `Dipakai di ${menus.length} menu: ${menus.join(", ")}`
                  : "Belum dipasang ke menu"}
              </span>
            </Link>
            {a.is_active ? (
              <ConfirmButton
                action={setAddonActive.bind(null, a.id, false)}
                label="Nonaktifkan"
                question="Sembunyikan dari pemesan?"
                confirmLabel="Ya"
                stack
                className={textAction}
              />
            ) : (
              <form action={setAddonActive.bind(null, a.id, true)}>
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

async function ProductList() {
  const { supabase, store } = await requireOwner();
  if (!store) return <p>Toko belum terhubung.</p>;
  const { data, error } = await supabase
    .from("products")
    .select(
      "id, name, description, base_price, photo_path, is_active, product_addons(addons(name))",
    )
    .eq("store_id", store.id)
    .order("is_active", { ascending: false })
    .order("sort")
    .order("name");
  if (error) return <LoadError what="menu" error={error} />;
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
              {p.product_addons.length > 0 && (
                <span className="text-ink-soft mt-0.5 block truncate text-[0.8125rem]">
                  Add-on:{" "}
                  {p.product_addons
                    .map((pa) => pa.addons?.name)
                    .filter(Boolean)
                    .join(", ")}
                </span>
              )}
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

/**
 * Gagal membaca database (mis. migrasi belum dijalankan) harus terlihat sebagai error, bukan
 * tampil sebagai daftar kosong yang mengajak owner membuat menu lagi.
 */
function LoadError({
  what,
  error,
}: {
  what: string;
  error: { message: string };
}) {
  console.error(`[menu] gagal memuat ${what}:`, error);
  return (
    <p
      role="alert"
      className="bg-pill-negative text-pill-negative-ink rounded-2xl px-4 py-3 text-sm font-medium"
    >
      Daftar {what} gagal dimuat. Muat ulang halaman ini; kalau masih gagal,
      hubungi tim bitbaki.com.
    </p>
  );
}
