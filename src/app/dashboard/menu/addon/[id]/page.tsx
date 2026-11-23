import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Trash2 } from "lucide-react";
import { AddonForm } from "@/components/owner/addon-form";
import { ConfirmButton } from "@/components/owner/confirm-button";
import { OwnerPage } from "@/components/owner/owner-page";
import { textAction } from "@/components/owner/ui";
import { requireOwner } from "@/lib/owner";
import { deleteAddon, saveAddon } from "../../actions";
import { FormSkeleton } from "@/components/owner/skeleton";
import { versionKey } from "@/lib/version-key";

export const metadata: Metadata = {
  title: "Ubah add-on · Lapak PO",
  robots: { index: false },
};

type Props = PageProps<"/dashboard/menu/addon/[id]">;

export default function EditAddonPage({ params }: Props) {
  return (
    <OwnerPage title="Ubah add-on" back="/dashboard/menu?tab=addon">
      <Suspense fallback={<FormSkeleton />}>
        <EditAddon params={params} />
      </Suspense>
    </OwnerPage>
  );
}

async function EditAddon({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const { supabase, store } = await requireOwner();
  if (!store || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [{ data: addon }, { data: products }, { data: cost }] =
    await Promise.all([
      supabase
        .from("addons")
        .select("id, name, price, is_active, product_addons(product_id)")
        .eq("id", id)
        .eq("store_id", store.id)
        .maybeSingle(),
      supabase
        .from("products")
        .select("id, name, is_active")
        .eq("store_id", store.id)
        // Menu bervarian belum mendukung add-on.
        .is("parent_id", null)
        .is("variant_label", null)
        .order("is_active", { ascending: false })
        .order("sort")
        .order("name"),
      supabase
        .from("addon_costs")
        .select("hpp")
        .eq("addon_id", id)
        .maybeSingle(),
    ]);
  if (!addon) notFound();
  return (
    <>
      <AddonForm
        key={versionKey([addon, products, cost])}
        action={saveAddon.bind(null, addon.id)}
        products={products ?? []}
        initial={{
          name: addon.name,
          price: addon.price,
          hpp: cost?.hpp ?? null,
          is_active: addon.is_active,
          product_ids: addon.product_addons.map((pa) => pa.product_id),
        }}
        submitLabel="Simpan perubahan"
      />
      <section
        aria-labelledby="hapus"
        className="border-line mt-8 border-t pt-6"
      >
        <h2 id="hapus" className="font-semibold">
          Hapus add-on
        </h2>
        <p className="text-ink-soft mt-1 mb-3 text-sm">
          Add-on hilang dari semua menu. Pesanan yang sudah masuk tetap mencatat
          add-on dan harganya.
        </p>
        <ConfirmButton
          action={deleteAddon.bind(null, addon.id)}
          label="Hapus add-on"
          question={`Hapus ${addon.name}?`}
          confirmLabel="Ya, hapus"
          icon={<Trash2 aria-hidden className="size-4" />}
          className={`${textAction} text-danger hover:text-danger -ml-3`}
        />
      </section>
    </>
  );
}
