import { Suspense } from "react";
import type { Metadata } from "next";
import { AddonForm } from "@/components/owner/addon-form";
import { OwnerPage } from "@/components/owner/owner-page";
import { requireOwner } from "@/lib/owner";
import { saveAddon } from "../../actions";
import { FormSkeleton } from "@/components/owner/skeleton";

export const metadata: Metadata = {
  title: "Tambah add-on · Lapak PO",
  robots: { index: false },
};

export default function NewAddonPage() {
  return (
    <OwnerPage title="Tambah add-on" back="/dashboard/menu?tab=addon">
      <Suspense fallback={<FormSkeleton />}>
        <NewAddon />
      </Suspense>
    </OwnerPage>
  );
}

async function NewAddon() {
  const { supabase, store } = await requireOwner();
  if (!store) return <p>Toko belum terhubung.</p>;
  const { data: products } = await supabase
    .from("products")
    .select("id, name, is_active")
    .eq("store_id", store.id)
    // Menu bervarian belum mendukung add-on.
    .is("parent_id", null)
    .is("variant_label", null)
    .order("is_active", { ascending: false })
    .order("sort")
    .order("name");
  return (
    <AddonForm
      action={saveAddon.bind(null, null)}
      products={products ?? []}
      initial={{
        name: "",
        price: null,
        hpp: null,
        is_active: true,
        product_ids: [],
      }}
      submitLabel="Simpan add-on"
    />
  );
}
