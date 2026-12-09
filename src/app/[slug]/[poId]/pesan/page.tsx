import { pickupLocation, rowPoint } from "@/lib/domain/location";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { StoreShell } from "@/components/store/store-shell";
import { StoreSkeleton } from "@/components/store/skeleton";
import { CheckoutForm } from "@/components/store/checkout-form";
import { formatDate, formatDateChoices } from "@/lib/domain/format";
import { isPoOpen, localToday } from "@/lib/domain/schedule";
import { getMenu, getPreOrder, getStore } from "@/lib/storefront";

type Props = PageProps<"/[slug]/[poId]/pesan">;

export const metadata: Metadata = {
  title: "Pesan · Lapak PO",
  robots: { index: false },
};

export default function CheckoutPage({ params }: Props) {
  return (
    <Suspense fallback={<StoreSkeleton />}>
      <CheckoutContent params={params} />
    </Suspense>
  );
}

async function CheckoutContent({ params }: Pick<Props, "params">) {
  const { slug, poId } = await params;
  const store = await getStore(slug);
  if (!store) notFound();
  const po = await getPreOrder(store.id, poId);
  if (!po) notFound();

  const items = await getMenu(po.id);
  // Tanggal yang sudah lewat tidak bisa dipilih lagi (create_order juga menolaknya).
  const today = localToday(store.timezone);
  const dates = po.delivery_dates.filter((d) => d >= today);
  const pickup = pickupLocation(po, store);

  return (
    <StoreShell store={store}>
      <div className="px-4 pt-2 pb-4">
        <h1 className="t-heading text-3xl">Data pemesan</h1>
        <p className="text-ink-soft mt-2">{po.title}</p>
        <p className="text-ink-soft">
          Kirim{" "}
          {po.delivery_dates.length === 1
            ? formatDate(po.delivery_date)
            : formatDateChoices(po.delivery_dates)}
        </p>
      </div>
      <CheckoutForm
        slug={slug}
        poId={po.id}
        poTitle={po.title}
        open={isPoOpen(po)}
        dates={po.delivery_dates.length === 1 ? po.delivery_dates : dates}
        items={items}
        store={{ name: store.name, wa_number: store.wa_number }}
        allowPickup={po.allow_pickup}
        allowDelivery={po.allow_delivery}
        shipping={{ mode: po.shipping_mode, fee: po.shipping_flat_fee }}
        pickup={{
          address: pickup.address,
          mapsUrl: pickup.mapsUrl,
          point: pickup.point ?? rowPoint(store, "pickup"),
          timeNote: po.pickup_time_note,
        }}
        backHref={`/${slug}/${po.id}`}
      />
    </StoreShell>
  );
}
