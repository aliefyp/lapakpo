import "server-only";
import { createPublicClient, storagePublicUrl } from "@/lib/supabase/public";
import type { Database } from "@/lib/supabase/database.types";
import { remainingByItem } from "@/lib/domain/quota";

type Tables = Database["public"]["Tables"];
export type Store = Tables["stores"]["Row"] & { logoUrl: string | null };
export type PreOrder = Tables["pre_orders"]["Row"];
export type MenuItem = {
  id: string;
  price: number;
  quota: number | null;
  remaining: number | null;
  name: string;
  description: string | null;
  photoUrl: string | null;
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
  return data ? { ...data, logoUrl: storagePublicUrl(data.logo_path) } : null;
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

/** Menu PO beserta sisa kuota untuk satu tanggal kirim (null: tanggal belum dipilih). */
export async function getMenu(
  poId: string,
  deliveryDate: string | null,
): Promise<MenuItem[]> {
  const db = createPublicClient();
  const [itemsResult, usage] = await Promise.all([
    db
      .from("po_items")
      .select(
        "id, price, quota_per_date, sort, products(name, description, photo_path)",
      )
      .eq("pre_order_id", poId)
      .order("sort"),
    deliveryDate
      ? db
          .rpc("po_item_usage", {
            p_pre_order_id: poId,
            p_delivery_date: deliveryDate,
          })
          .then((r) => unwrap(r, "sisa kuota") ?? [])
      : Promise.resolve([]),
  ]);
  const rows = unwrap(itemsResult, "menu PO") ?? [];
  const remaining = remainingByItem(rows, usage);
  return rows.map((row) => ({
    id: row.id,
    price: row.price,
    quota: row.quota_per_date,
    remaining: deliveryDate
      ? (remaining.get(row.id) ?? null)
      : row.quota_per_date,
    name: row.products?.name ?? "",
    description: row.products?.description ?? null,
    photoUrl: storagePublicUrl(row.products?.photo_path ?? null),
  }));
}
