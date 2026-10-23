import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { StoreShell } from "@/components/store/store-shell";
import { StoreSkeleton } from "@/components/store/skeleton";
import { CheckoutForm } from "@/components/store/checkout-form";
import { formatDate } from "@/lib/domain/format";
import { isDateOrderable, isPoOpen } from "@/lib/domain/schedule";
import { getMenu, getPreOrder, getStore } from "@/lib/storefront";

type Props = PageProps<"/[slug]/[poId]/pesan">;

export const metadata: Metadata = {
  title: "Pesan · Larisin",
  robots: { index: false },
};

export default function CheckoutPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<StoreSkeleton />}>
      <CheckoutContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function CheckoutContent({
  params,
  searchParams,
}: Pick<Props, "params" | "searchParams">) {
  const { slug, poId } = await params;
  const { tanggal } = await searchParams;
  const store = await getStore(slug);
  if (!store) notFound();
  const po = await getPreOrder(store.id, poId);
  if (!po) notFound();

  const date =
    po.date_mode === "fixed"
      ? po.fixed_date
      : typeof tanggal === "string"
        ? tanggal
        : null;
  const dateOk =
    !!date && isPoOpen(po) && isDateOrderable(po, date, store.timezone);
  const items = await getMenu(po.id, dateOk ? date : null);
  const pickupAddress = po.pickup_address ?? store.pickup_address;
  const pickupMapsUrl = po.pickup_address
    ? po.pickup_maps_url
    : store.pickup_maps_url;

  return (
    <StoreShell store={store}>
      <div className="px-4 pt-2 pb-4">
        <h1 className="text-3xl leading-none font-extrabold [font-stretch:75%]">
          Data pemesan
        </h1>
        <p className="text-ink-soft mt-2">
          {po.title}
          {date ? ` · ${formatDate(date)}` : ""}
        </p>
      </div>
      <CheckoutForm
        slug={slug}
        poId={po.id}
        poTitle={po.title}
        date={dateOk ? date : null}
        items={items}
        store={{ name: store.name, wa_number: store.wa_number }}
        allowPickup={po.allow_pickup}
        allowDelivery={po.allow_delivery}
        pickup={{
          address: pickupAddress,
          mapsUrl: pickupMapsUrl,
          timeNote: po.pickup_time_note,
        }}
        backHref={`/${slug}/${po.id}${date ? `?tanggal=${date}` : ""}`}
      />
    </StoreShell>
  );
}
