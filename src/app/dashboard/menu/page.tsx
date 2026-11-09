import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import {
  ChevronRight,
  CirclePlus,
  FolderOpen,
  Package,
  Plus,
} from "lucide-react";
import { OwnerPage, addButton } from "@/components/owner/owner-page";
import { ActionButton, ConfirmButton } from "@/components/owner/confirm-button";
import {
  EmptyState,
  Pill,
  Tile,
  card,
  dangerAction,
  textAction,
} from "@/components/owner/ui";
import { ViewTabs } from "@/components/owner/view-tabs";
import { formatRupiah } from "@/lib/domain/format";
import { groupSummary } from "@/lib/domain/variants";
import { requireOwner, storeCategories } from "@/lib/owner";
import { groupByCategory } from "@/lib/domain/categories";
import { storagePublicUrl } from "@/lib/supabase/public";
import { setAddonActive, setProductActive } from "./actions";
import { ListSkeleton } from "@/components/owner/skeleton";

export const metadata: Metadata = {
  title: "Menu · Lapak PO",
  robots: { index: false },
};

type Props = PageProps<"/dashboard/menu">;
type Tab = "menu" | "kategori" | "addon";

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
  const tab = (await searchParams).tab;
  return tab === "addon" || tab === "kategori" ? tab : "menu";
}

async function AddAction({ searchParams }: Pick<Props, "searchParams">) {
  const tab = await currentTab(searchParams);
  const [href, label] = {
    menu: ["/dashboard/menu/baru", "Tambah menu"],
    kategori: ["/dashboard/menu/kategori/baru", "Tambah kategori"],
    addon: ["/dashboard/menu/addon/baru", "Tambah add-on"],
  }[tab];
  return (
    <Link href={href} className={addButton}>
      <Plus aria-hidden className="size-5" />
      {label}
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
            key: "kategori",
            label: "Kategori",
            icon: FolderOpen,
            href: "/dashboard/menu?tab=kategori",
            current: tab === "kategori",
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
      <Suspense fallback={<ListSkeleton rows={6} grid />}>
        {tab === "addon" ? (
          <AddonList />
        ) : tab === "kategori" ? (
          <CategoryList />
        ) : (
          <ProductList />
        )}
      </Suspense>
    </>
  );
}

async function CategoryList() {
  const { supabase, store } = await requireOwner();
  if (!store) return <p>Toko belum terhubung.</p>;
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, description, sort, products(id, parent_id)")
    .eq("store_id", store.id)
    .order("sort")
    .order("name");
  if (error) return <LoadError what="kategori" error={error} />;
  // Varian ikut kategori induknya; dihitung sekali lewat induknya.
  const categories = (data ?? []).map((c) => ({
    ...c,
    products: c.products.filter((p) => !p.parent_id),
  }));
  if (categories.length === 0) {
    return (
      <EmptyState
        icon={FolderOpen}
        title="Belum ada kategori"
        action={
          <Link href="/dashboard/menu/kategori/baru" className={addButton}>
            <Plus aria-hidden className="size-4" />
            Buat kategori
          </Link>
        }
      >
        Kategori mengelompokkan menu di halaman pemesan, misalnya &ldquo;Dimsum
        Ori&rdquo; atau &ldquo;Minuman&rdquo;. Boleh dilewati kalau menu Anda
        sedikit.
      </EmptyState>
    );
  }
  return (
    <ul className="grid gap-3 lg:grid-cols-2">
      {categories.map((c, index) => (
        <li key={c.id} className={`${card} p-0`}>
          <Link
            href={`/dashboard/menu/kategori/${c.id}`}
            className="group flex items-center gap-3 rounded-2xl p-3 sm:gap-4"
          >
            <Tile index={index + 2} className="size-14">
              <FolderOpen className="size-6" strokeWidth={1.75} />
            </Tile>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold group-hover:underline">
                {c.name}
              </span>
              <span
                className={`mt-0.5 block text-[0.8125rem] ${c.products.length ? "text-ink-soft" : "text-pill-warning-ink"}`}
              >
                {c.products.length
                  ? `${c.products.length} menu`
                  : "Belum ada menu"}
              </span>
              {c.description && (
                <span className="text-ink-soft mt-0.5 block truncate text-sm">
                  {c.description}
                </span>
              )}
            </span>
            <ChevronRight
              aria-hidden
              className="text-ink-soft size-4 shrink-0"
            />
          </Link>
        </li>
      ))}
    </ul>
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
      <EmptyState
        icon={CirclePlus}
        title="Belum ada add-on"
        action={
          <Link href="/dashboard/menu/addon/baru" className={addButton}>
            <Plus aria-hidden className="size-4" />
            Buat add-on
          </Link>
        }
      >
        Add-on adalah tambahan berbayar seperti mentai atau ekstra keju. Pilih
        menu mana yang bisa memakainya.
      </EmptyState>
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
                  ? `Dipakai di ${menus.length} menu`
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
                className={dangerAction}
              />
            ) : (
              <ActionButton
                action={setAddonActive.bind(null, a.id, true)}
                className={textAction}
              >
                Aktifkan
              </ActionButton>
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
      "id, name, description, base_price, photo_path, is_active, category_id, sort, parent_id, variant_label, variant_name, product_addons(addons(name))",
    )
    .eq("store_id", store.id)
    .order("is_active", { ascending: false })
    .order("sort")
    .order("name");
  if (error) return <LoadError what="menu" error={error} />;
  const all = data ?? [];
  // Varian tidak punya kartu sendiri; mereka diringkas di kartu induknya.
  const variantsOf = new Map<string, typeof all>();
  for (const p of all)
    if (p.parent_id)
      variantsOf.set(p.parent_id, [...(variantsOf.get(p.parent_id) ?? []), p]);
  const products = all.filter((p) => !p.parent_id);
  if (products.length === 0) {
    return (
      <EmptyState
        icon={Package}
        title="Belum ada menu"
        action={
          <Link href="/dashboard/menu/baru" className={addButton}>
            <Plus aria-hidden className="size-4" />
            Tambah menu pertama
          </Link>
        }
      >
        Tambahkan menu yang biasa Anda jual. Nanti tinggal dipilih, dengan harga
        dan kuota, saat membuat Pre Order.
      </EmptyState>
    );
  }
  const categories = await storeCategories(supabase, store.id);
  const groups = groupByCategory(
    products.map((p) => ({ ...p, categoryId: p.category_id })),
    categories,
  );
  // Warna petak bergilir menurut urutan di seluruh daftar, bukan per kategori.
  const position = new Map(products.map((p, i) => [p.id, i]));
  return (
    <div className="flex flex-col gap-6">
      {groups.map((group) => (
        <section key={group.category?.id ?? "lainnya"}>
          {/* Tanpa kategori sama sekali: daftar biasa tanpa judul. */}
          {categories.length > 0 && (
            <h2 className="mb-2 flex items-baseline gap-2 text-sm font-semibold">
              {group.category ? (
                <Link
                  href={`/dashboard/menu/kategori/${group.category.id}`}
                  className="hover:underline"
                >
                  {group.category.name}
                </Link>
              ) : (
                "Tanpa kategori"
              )}
              <span className="text-ink-soft font-normal tabular-nums">
                {group.items.length}
              </span>
            </h2>
          )}
          <ul className="grid gap-3 lg:grid-cols-2">
            {group.items.map((p) => {
              const index = position.get(p.id) ?? 0;
              const photo = storagePublicUrl(p.photo_path);
              const kids = (variantsOf.get(p.id) ?? []).sort(
                (a, b) => a.sort - b.sort,
              );
              const shown = kids.filter((k) => k.is_active);
              const prices =
                shown.length > 0
                  ? groupSummary(
                      shown.map((k) => ({
                        price: k.base_price,
                        remaining: null,
                      })),
                    )
                  : null;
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
                    {p.variant_label ? (
                      <>
                        <span
                          className={`mt-0.5 block text-sm whitespace-nowrap tabular-nums ${prices ? "text-ink-soft" : "text-pill-warning-ink"}`}
                        >
                          {!prices
                            ? kids.length === 0
                              ? "Belum ada varian"
                              : "Semua varian disembunyikan"
                            : prices.uniform
                              ? formatRupiah(prices.from)
                              : `${formatRupiah(prices.from)} – ${formatRupiah(prices.to)}`}
                        </span>
                        {shown.length > 0 && (
                          <span className="text-ink-soft mt-0.5 block truncate text-[0.8125rem]">
                            {shown.length} varian · {p.variant_label}:{" "}
                            {shown.map((k) => k.variant_name).join(", ")}
                            {kids.length > shown.length &&
                              ` · ${kids.length - shown.length} disembunyikan`}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-ink-soft mt-0.5 block text-sm tabular-nums">
                        {formatRupiah(p.base_price)}
                      </span>
                    )}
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
                      className={dangerAction}
                    />
                  ) : (
                    <ActionButton
                      action={setProductActive.bind(null, p.id, true)}
                      className={textAction}
                    >
                      Aktifkan
                    </ActionButton>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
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
