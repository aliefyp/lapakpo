import { Suspense } from "react";
import type { Metadata } from "next";
import { OwnerPage } from "@/components/owner/owner-page";
import { ProductForm } from "@/components/owner/product-form";
import { requireOwner, storeAddons, storeCategories } from "@/lib/owner";
import { saveProduct } from "../actions";
import { FormSkeleton } from "@/components/owner/skeleton";

export const metadata: Metadata = {
  title: "Tambah menu · Lapak PO",
  robots: { index: false },
};

export default function NewProductPage() {
  return (
    <OwnerPage title="Tambah menu" back="/dashboard/menu">
      <Suspense fallback={<FormSkeleton />}>
        <NewProduct />
      </Suspense>
    </OwnerPage>
  );
}

async function NewProduct() {
  const { supabase, store } = await requireOwner();
  if (!store) return <p>Toko belum terhubung.</p>;
  const [addons, categories] = await Promise.all([
    storeAddons(supabase, store.id),
    storeCategories(supabase, store.id),
  ]);
  return (
    <ProductForm
      action={saveProduct.bind(null, null)}
      storeId={store.id}
      addons={addons}
      categories={categories}
      canMakeGroup
      publicBase={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public`}
      initial={{
        name: "",
        description: "",
        base_price: 0,
        hpp: null,
        photo_path: null,
        is_active: true,
        addon_ids: [],
        category_id: null,
      }}
      submitLabel="Simpan menu"
    />
  );
}
