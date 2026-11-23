import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { OwnerPage } from "@/components/owner/owner-page";
import { ProductForm } from "@/components/owner/product-form";
import { requireOwner, storeAddons, storeCategories } from "@/lib/owner";
import { saveProduct } from "../actions";
import { FormSkeleton } from "@/components/owner/skeleton";
import { versionKey } from "@/lib/version-key";

export const metadata: Metadata = {
  title: "Ubah menu · Lapak PO",
  robots: { index: false },
};

type Props = PageProps<"/dashboard/menu/[id]">;

export default function EditProductPage({ params }: Props) {
  return (
    <OwnerPage title="Ubah menu" back="/dashboard/menu">
      <Suspense fallback={<FormSkeleton />}>
        <EditProduct params={params} />
      </Suspense>
    </OwnerPage>
  );
}

async function EditProduct({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const { supabase, store } = await requireOwner();
  if (!store || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [{ data: product }, addons, categories] = await Promise.all([
    supabase
      .from("products")
      .select("*, product_addons(addon_id)")
      .eq("id", id)
      .eq("store_id", store.id)
      .maybeSingle(),
    storeAddons(supabase, store.id),
    storeCategories(supabase, store.id),
  ]);
  if (!product) notFound();
  // Varian diubah lewat menu induknya.
  if (product.parent_id) redirect(`/dashboard/menu/${product.parent_id}`);
  const { data: kids } = product.variant_label
    ? await supabase
        .from("products")
        .select("id, variant_name, base_price, photo_path, is_active")
        .eq("parent_id", product.id)
        .order("sort")
    : { data: null };
  // Modal per porsi dari tabel biaya (hanya owner), untuk menu ini atau tiap variannya.
  const { data: costs } = await supabase
    .from("product_costs")
    .select("product_id, hpp")
    .in("product_id", [product.id, ...(kids ?? []).map((k) => k.id)]);
  const hppOf = new Map((costs ?? []).map((c) => [c.product_id, c.hpp]));
  return (
    <ProductForm
      key={versionKey([product, addons, categories, kids, costs])}
      action={saveProduct.bind(null, product.id)}
      storeId={store.id}
      addons={addons}
      categories={categories}
      publicBase={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public`}
      initial={{
        name: product.name,
        description: product.description ?? "",
        base_price: product.base_price,
        hpp: hppOf.get(product.id) ?? null,
        photo_path: product.photo_path,
        is_active: product.is_active,
        addon_ids: product.product_addons.map((pa) => pa.addon_id),
        category_id: product.category_id,
        group: product.variant_label
          ? {
              label: product.variant_label,
              variants: (kids ?? []).map((kid) => ({
                id: kid.id,
                name: kid.variant_name ?? "",
                price: String(kid.base_price),
                hpp: hppOf.has(kid.id) ? String(hppOf.get(kid.id)) : "",
                photo_path: kid.photo_path ?? "",
                is_active: kid.is_active,
              })),
            }
          : undefined,
      }}
      submitLabel="Simpan perubahan"
    />
  );
}
