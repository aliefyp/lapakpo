import { rowPoint } from "@/lib/domain/location";
import { isPro } from "@/lib/domain/plan";
import { Suspense } from "react";
import type { Metadata } from "next";
import { OwnerPage } from "@/components/owner/owner-page";
import { PoForm } from "@/components/owner/po-form";
import { TIMEZONE_LABEL, type StoreTimezone } from "@/lib/domain/schedule";
import { requireOwner } from "@/lib/owner";
import { getOtherOpenPo, poFormInitial } from "@/lib/po-form-data";
import { savePo } from "../actions";
import { FormSkeleton } from "@/components/owner/skeleton";

export const metadata: Metadata = {
  title: "Buat Pre Order · Lapak PO",
  robots: { index: false },
};

export default function NewPoPage() {
  return (
    <OwnerPage title="Buat Pre Order" back="/dashboard/po">
      <Suspense fallback={<FormSkeleton />}>
        <NewPo />
      </Suspense>
    </OwnerPage>
  );
}

async function NewPo() {
  const { supabase, store } = await requireOwner();
  if (!store) return <p>Toko belum terhubung.</p>;
  const [{ data: products }, openPo] = await Promise.all([
    supabase
      .from("products")
      .select(
        "id, name, base_price, is_active, sort, parent_id, variant_label, variant_name, product_addons(addons(name, is_active)), product_costs(hpp)",
      )
      .eq("store_id", store.id)
      .order("sort")
      .order("name"),
    getOtherOpenPo(supabase, store.id, isPro(store)),
  ]);
  return (
    <PoForm
      action={savePo.bind(null, null)}
      initial={poFormInitial(store)}
      storeId={store.id}
      publicBase={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public`}
      products={(products ?? []).map(
        ({ product_addons, product_costs, ...p }) => ({
          ...p,
          hpp: product_costs?.hpp ?? null,
          addons: product_addons
            .filter((pa) => pa.addons?.is_active)
            .map((pa) => pa.addons!.name),
        }),
      )}
      timezoneLabel={TIMEZONE_LABEL[store.timezone as StoreTimezone] ?? "WIB"}
      storePickupAddress={store.pickup_address}
      storePickupPoint={rowPoint(store, "pickup")}
      submitLabel="Simpan PO"
      openPo={openPo}
      multiPo={isPro(store)}
    />
  );
}
