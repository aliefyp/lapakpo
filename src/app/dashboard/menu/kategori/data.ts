import "server-only";
import type { OwnerClient } from "@/lib/owner";

/** Semua menu toko beserta nama kategorinya sekarang, untuk form kategori. */
export async function categoryFormProducts(
  supabase: OwnerClient,
  storeId: string,
) {
  const { data } = await supabase
    .from("products")
    .select("id, name, is_active, category_id, categories(name)")
    .eq("store_id", storeId)
    // Varian ikut kategori induknya; yang dipilih di sini induknya.
    .is("parent_id", null)
    .order("is_active", { ascending: false })
    .order("sort")
    .order("name");
  return (data ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    is_active: p.is_active,
    category_id: p.category_id,
    category: p.categories?.name ?? null,
  }));
}
