import { Suspense } from "react";
import type { Metadata } from "next";
import { CategoryForm } from "@/components/owner/category-form";
import { OwnerPage } from "@/components/owner/owner-page";
import { requireOwner } from "@/lib/owner";
import { saveCategory } from "../../actions";
import { categoryFormProducts } from "../data";
import { FormSkeleton } from "@/components/owner/skeleton";

export const metadata: Metadata = {
  title: "Tambah kategori · Lapak PO",
  robots: { index: false },
};

export default function NewCategoryPage() {
  return (
    <OwnerPage title="Tambah kategori" back="/dashboard/menu?tab=kategori">
      <Suspense fallback={<FormSkeleton />}>
        <NewCategory />
      </Suspense>
    </OwnerPage>
  );
}

async function NewCategory() {
  const { supabase, store } = await requireOwner();
  if (!store) return <p>Toko belum terhubung.</p>;
  return (
    <CategoryForm
      action={saveCategory.bind(null, null)}
      products={await categoryFormProducts(supabase, store.id)}
      initial={{ name: "", description: "", product_ids: [] }}
      submitLabel="Simpan kategori"
    />
  );
}
