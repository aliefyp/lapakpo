import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Trash2 } from "lucide-react";
import { CategoryForm } from "@/components/owner/category-form";
import { ConfirmButton } from "@/components/owner/confirm-button";
import { OwnerPage } from "@/components/owner/owner-page";
import { textAction } from "@/components/owner/ui";
import { requireOwner } from "@/lib/owner";
import { deleteCategory, saveCategory } from "../../actions";
import { categoryFormProducts } from "../data";
import { FormSkeleton } from "@/components/owner/skeleton";
import { versionKey } from "@/lib/version-key";

export const metadata: Metadata = {
  title: "Ubah kategori · Lapak PO",
  robots: { index: false },
};

type Props = PageProps<"/dashboard/menu/kategori/[id]">;

export default function EditCategoryPage({ params }: Props) {
  return (
    <OwnerPage title="Ubah kategori" back="/dashboard/menu?tab=kategori">
      <Suspense fallback={<FormSkeleton />}>
        <EditCategory params={params} />
      </Suspense>
    </OwnerPage>
  );
}

async function EditCategory({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const { supabase, store } = await requireOwner();
  if (!store || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [{ data: category }, products] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, description")
      .eq("id", id)
      .eq("store_id", store.id)
      .maybeSingle(),
    categoryFormProducts(supabase, store.id),
  ]);
  if (!category) notFound();
  return (
    <>
      <CategoryForm
        key={versionKey([category, products])}
        action={saveCategory.bind(null, category.id)}
        products={products}
        initial={{
          name: category.name,
          description: category.description ?? "",
          product_ids: products
            .filter((p) => p.category_id === category.id)
            .map((p) => p.id),
        }}
        submitLabel="Simpan perubahan"
      />
      <section
        aria-labelledby="hapus"
        className="border-line mt-8 border-t pt-6"
      >
        <h2 id="hapus" className="font-semibold">
          Hapus kategori
        </h2>
        <p className="text-ink-soft mt-1 mb-3 text-sm">
          Menunya tidak ikut terhapus; menu itu tampil tanpa kategori.
        </p>
        <ConfirmButton
          action={deleteCategory.bind(null, category.id)}
          label="Hapus kategori"
          question={`Hapus ${category.name}?`}
          confirmLabel="Ya, hapus"
          icon={<Trash2 aria-hidden className="size-4" />}
          className={`${textAction} text-danger hover:text-danger -ml-3`}
        />
      </section>
    </>
  );
}
