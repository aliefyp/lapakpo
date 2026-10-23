import { Suspense } from "react";
import type { Metadata } from "next";
import { OwnerPage } from "@/components/owner/owner-page";
import { ProductForm } from "@/components/owner/product-form";
import { requireOwner } from "@/lib/owner";
import { saveProduct } from "../actions";

export const metadata: Metadata = {
  title: "Tambah menu · Larisin",
  robots: { index: false },
};

export default function NewProductPage() {
  return (
    <OwnerPage title="Tambah menu" back="/dashboard/menu">
      <Suspense fallback={<p className="text-ink-soft">Memuat…</p>}>
        <NewProduct />
      </Suspense>
    </OwnerPage>
  );
}

async function NewProduct() {
  const { store } = await requireOwner();
  if (!store) return <p>Toko belum terhubung.</p>;
  return (
    <ProductForm
      action={saveProduct.bind(null, null)}
      storeId={store.id}
      publicBase={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public`}
      initial={{
        name: "",
        description: "",
        base_price: 0,
        photo_path: null,
        is_active: true,
      }}
      submitLabel="Simpan menu"
    />
  );
}
