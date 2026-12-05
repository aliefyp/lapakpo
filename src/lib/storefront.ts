import "server-only";
import { createPublicClient, storagePublicUrl } from "@/lib/supabase/public";
import type { Database } from "@/lib/supabase/database.types";
import { remainingByItem } from "@/lib/domain/quota";
import type { AddonSnap } from "@/lib/domain/addons";
import type { Category } from "@/lib/domain/categories";
import type { VariantInfo } from "@/lib/domain/variants";

type Tables = Database["public"]["Tables"];
/** Toko yang terlihat publik: RLS menyembunyikan toko draf, jadi nomor WhatsApp pasti ada. */
export type Store = Omit<Tables["stores"]["Row"], "wa_number"> & {
  wa_number: string;
  logoUrl: string | null;
  qrisUrl: string | null;
};
export type PreOrder = Tables["pre_orders"]["Row"];
export type MenuItem = {
  id: string;
  price: number;
  quota: number | null;
  remaining: number | null;
  name: string;
  description: string | null;
  photoUrl: string | null;
  /** Add-on aktif yang bisa dipilih untuk menu ini. */
  addons: AddonSnap[];
  /** Kategori pengelompok di halaman toko (null = tanpa kategori). */
  categoryId: string | null;
  category: Category | null;
  /** Ada bila menu ini satu varian dari sebuah menu induk (mis. "Kaos Polos" ukuran M). */
  variant: VariantInfo | null;
};

/**
 * Gagal membaca Supabase (key salah, migrasi belum jalan, jaringan) harus terlihat sebagai error,
 * bukan disamarkan menjadi "halaman tidak ditemukan".
 */
function unwrap<T>(
  result: { data: T; error: { message: string; code?: string } | null },
  what: string,
): T {
  if (result.error) {
    console.error(`[storefront] gagal membaca ${what}:`, result.error);
    throw new Error(
      `Gagal membaca ${what} dari Supabase: ${result.error.message}`,
    );
  }
  return result.data;
}

export async function getStore(slug: string): Promise<Store | null> {
  const data = unwrap(
    await createPublicClient()
      .from("stores")
      .select("*")
      .eq("slug", slug)
      .maybeSingle(),
    "toko",
  );
  if (!data?.wa_number) return null;
  return {
    ...data,
    wa_number: data.wa_number,
    logoUrl: storagePublicUrl(data.logo_path),
    qrisUrl: storagePublicUrl(data.payment_qris_path),
  };
}

/** PO yang terlihat publik (dibuka dan ditutup), terbaru dulu. */
export async function getVisiblePreOrders(
  storeId: string,
): Promise<PreOrder[]> {
  const data = unwrap(
    await createPublicClient()
      .from("pre_orders")
      .select("*")
      .eq("store_id", storeId)
      .neq("status", "draft")
      .order("closes_at", { ascending: false }),
    "daftar PO",
  );
  return data ?? [];
}

export async function getPreOrder(
  storeId: string,
  poId: string,
): Promise<PreOrder | null> {
  if (!/^[0-9a-f-]{36}$/i.test(poId)) return null;
  return unwrap(
    await createPublicClient()
      .from("pre_orders")
      .select("*")
      .eq("id", poId)
      .eq("store_id", storeId)
      .neq("status", "draft")
      .maybeSingle(),
    "PO",
  );
}

type ParentRow = {
  id: string;
  name: string;
  description: string | null;
  photo_path: string | null;
  variant_label: string | null;
};

/**
 * Induk sebuah varian. PostgREST mengembalikan satu objek untuk relasi many-to-one, tetapi tipe
 * yang dibuat Supabase menganggap relasi ke tabel sendiri sebagai array; terima keduanya.
 */
function parentOf(parent: unknown): ParentRow | null {
  const value = Array.isArray(parent) ? parent[0] : parent;
  return (value as ParentRow | null | undefined) ?? null;
}

/** Menu PO beserta sisa kuotanya. */
export async function getMenu(poId: string): Promise<MenuItem[]> {
  const db = createPublicClient();
  const [itemsResult, usageResult] = await Promise.all([
    db
      .from("po_items")
      .select(
        "id, price, quota, sort, products(name, description, photo_path, variant_name, categories(id, name, description, sort), product_addons(addons(id, name, price, is_active, sort)), parent:parent_id(id, name, description, photo_path, variant_label))",
      )
      .eq("pre_order_id", poId)
      .order("sort"),
    db.rpc("po_item_usage", { p_pre_order_id: poId }),
  ]);
  const rows = unwrap(itemsResult, "menu PO") ?? [];
  const remaining = remainingByItem(
    rows,
    unwrap(usageResult, "sisa kuota") ?? [],
  );
  return rows.map((row) => {
    const parent = parentOf(row.products?.parent);
    return {
      id: row.id,
      price: row.price,
      quota: row.quota,
      remaining: remaining.get(row.id) ?? null,
      name: row.products?.name ?? "",
      description: row.products?.description ?? null,
      // Foto varian bila ada; kalau tidak, foto induknya.
      photoUrl: storagePublicUrl(
        row.products?.photo_path ?? parent?.photo_path ?? null,
      ),
      // RLS hanya mengembalikan add-on aktif; saringan di sini menjaga bila itu berubah.
      addons: (row.products?.product_addons ?? [])
        .flatMap((pa) => (pa.addons?.is_active ? [pa.addons] : []))
        .sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name))
        .map(({ id, name, price }) => ({ id, name, price })),
      categoryId: row.products?.categories?.id ?? null,
      category: row.products?.categories ?? null,
      variant:
        parent && row.products?.variant_name
          ? {
              groupId: parent.id,
              groupName: parent.name,
              groupDescription: parent.description,
              groupPhotoUrl: storagePublicUrl(parent.photo_path),
              label: parent.variant_label ?? "Pilihan",
              name: row.products.variant_name,
            }
          : null,
    };
  });
}
