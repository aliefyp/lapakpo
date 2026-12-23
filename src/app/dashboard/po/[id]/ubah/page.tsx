import { rowPoint } from "@/lib/domain/location";
import { isPro } from "@/lib/domain/plan";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { OwnerPage } from "@/components/owner/owner-page";
import { PoForm } from "@/components/owner/po-form";
import { TIMEZONE_LABEL, type StoreTimezone } from "@/lib/domain/schedule";
import { requireOwner } from "@/lib/owner";
import { getOtherOpenPo, poFormInitial } from "@/lib/po-form-data";
import { savePo } from "../../actions";
import { FormSkeleton } from "@/components/owner/skeleton";
import { versionKey } from "@/lib/version-key";

export const metadata: Metadata = {
  title: "Ubah Pre Order · Lapak PO",
  robots: { index: false },
};

type Props = PageProps<"/dashboard/po/[id]/ubah">;

export default function EditPoPage({ params }: Props) {
  return (
    <OwnerPage title="Ubah Pre Order" back="/dashboard/po">
      <Suspense fallback={<FormSkeleton />}>
        <EditPo params={params} />
      </Suspense>
    </OwnerPage>
  );
}

async function EditPo({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const { supabase, store } = await requireOwner();
  if (!store || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [{ data: po }, { data: products }, openPo] = await Promise.all([
    supabase
      .from("pre_orders")
      .select("*, po_items(product_id, price, quota, sort, po_item_costs(hpp))")
      .eq("id", id)
      .eq("store_id", store.id)
      .maybeSingle(),
    supabase
      .from("products")
      .select(
        "id, name, base_price, is_active, sort, parent_id, variant_label, variant_name, product_addons(addons(name, is_active)), product_costs(hpp)",
      )
      .eq("store_id", store.id)
      .order("sort")
      .order("name"),
    getOtherOpenPo(supabase, store.id, isPro(store), id),
  ]);
  if (!po) notFound();
  return (
    <PoForm
      key={versionKey([po, products, openPo])}
      action={savePo.bind(null, po.id)}
      initial={poFormInitial(store, po)}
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
      submitLabel="Simpan perubahan"
      openPo={openPo}
      multiPo={isPro(store)}
    />
  );
}
