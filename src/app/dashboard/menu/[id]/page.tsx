import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { OwnerPage } from "@/components/owner/owner-page";
import { ProductForm } from "@/components/owner/product-form";
import { requireOwner, storeAddons, storeCategories } from "@/lib/owner";
import { saveProduct } from "../actions";
import { FormSkeleton } from "@/components/owner/skeleton";
import { versionKey } from "@/lib/version-key";

export const metadata: Metadata = {
  title: "Ubah menu · Larisin",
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
  return (
    <ProductForm
      key={versionKey([product, addons, categories])}
      action={saveProduct.bind(null, product.id)}
      storeId={store.id}
      addons={addons}
      categories={categories}
      publicBase={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public`}
      initial={{
        name: product.name,
        description: product.description ?? "",
        base_price: product.base_price,
        photo_path: product.photo_path,
        is_active: product.is_active,
        addon_ids: product.product_addons.map((pa) => pa.addon_id),
        category_id: product.category_id,
      }}
      submitLabel="Simpan perubahan"
    />
  );
}
