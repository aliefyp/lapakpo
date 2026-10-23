import { Suspense } from "react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CheckCircle2, MapPin, MessageCircle } from "lucide-react";
import { ClearCart } from "@/components/store/clear-cart";
import { StoreShell } from "@/components/store/store-shell";
import { StoreSkeleton } from "@/components/store/skeleton";
import { formatDate, formatRupiah } from "@/lib/domain/format";
import { orderTotals } from "@/lib/domain/pricing";
import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/domain/status";
import { orderMessage, waLink } from "@/lib/domain/whatsapp";
import { getOrderForCustomer } from "@/lib/orders";

type Props = PageProps<"/[slug]/pesanan/[code]">;

export const metadata: Metadata = {
  title: "Pesanan · Larisin",
  robots: { index: false },
};

export default function OrderPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<StoreSkeleton />}>
      <OrderContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function OrderContent({
  params,
  searchParams,
}: Pick<Props, "params" | "searchParams">) {
  const { slug, code } = await params;
  const { t, baru } = await searchParams;
  const result = await getOrderForCustomer(
    slug,
    code,
    typeof t === "string" ? t : "",
  );
  if (!result) notFound();
  const { order, items, po, store } = result;

  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const orderUrl = `${origin}/${slug}/pesanan/${order.code}?t=${order.access_token}`;
  const pickupAddress = po.pickup_address ?? store.pickup_address;
  const pickupMapsUrl = po.pickup_address
    ? po.pickup_maps_url
    : store.pickup_maps_url;
  const totals = orderTotals({
    lines: items,
    shippingFee: order.shipping_fee,
    discount: order.discount,
    paymentStatus: order.payment_status,
    paidAmount: order.paid_amount,
  });

  const message = orderMessage({
    storeName: store.name,
    poTitle: po.title,
    code: order.code,
    customerName: order.customer_name,
    customerWa: order.customer_wa,
    deliveryDate: order.delivery_date,
    fulfillment: order.fulfillment,
    address: order.address,
    addressNote: order.address_note,
    pickupAddress,
    timeNote: order.time_note,
    notes: order.notes,
    items: items.map((i) => ({
      name: i.product_name,
      qty: i.qty,
      price: i.price,
    })),
    subtotal: order.subtotal,
    orderUrl,
  });
  const justPlaced = baru === "1";

  return (
    <StoreShell store={store}>
      {justPlaced && <ClearCart poId={order.pre_order_id} />}
      <section className="bg-banner text-banner-ink py-5 md:mx-[calc(50%-50vw)]">
        <div className="px-4 md:mx-auto md:max-w-lg">
          <p className="flex items-center gap-2 font-semibold">
            <CheckCircle2 aria-hidden className="size-5" />
            {justPlaced
              ? "Pesanan tercatat"
              : `Status: ${ORDER_STATUS_LABEL[order.status]}`}
          </p>
          <h1 className="mt-2 text-[2.75rem] leading-[0.95] font-extrabold tracking-tight uppercase [font-stretch:75%]">
            #{order.code}
          </h1>
          <p className="mt-3 font-medium">
            {po.title} · {formatDate(order.delivery_date)}
          </p>
        </div>
      </section>

      <div className="px-4 pt-5">
        {justPlaced && (
          <div className="bg-field rounded-md p-4">
            <p className="text-lg font-bold">
              Satu langkah lagi: kirim pesanan ke WhatsApp {store.name}
            </p>
            <p className="text-ink-soft mt-1">
              Owner akan mengonfirmasi pesanan
              {order.fulfillment === "delivery" ? ", ongkir," : ""} dan cara
              bayar lewat chat.
            </p>
          </div>
        )}
        <a
          href={waLink(store.wa_number, message)}
          className="bg-accent text-accent-ink mt-4 flex h-14 items-center justify-center gap-2 rounded-md text-lg font-bold"
        >
          <MessageCircle aria-hidden className="size-5" />
          Kirim ke WhatsApp owner
        </a>

        <h2 className="text-ink-soft mt-8 text-sm font-semibold">
          Rincian pesanan
        </h2>
        <ul className="border-line mt-2 space-y-1.5 border-b pb-3">
          {items.map((i) => (
            <li key={i.id} className="flex gap-3">
              <span className="min-w-0 flex-1">
                {i.product_name}{" "}
                <span className="text-ink-soft">× {i.qty}</span>
              </span>
              <span className="tabular-nums">
                {formatRupiah(i.price * i.qty)}
              </span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1.5 tabular-nums">
          <Row label="Subtotal" value={formatRupiah(order.subtotal)} />
          {order.fulfillment === "delivery" && (
            <Row
              label="Ongkir"
              value={
                order.shipping_fee > 0
                  ? formatRupiah(order.shipping_fee)
                  : "Menunggu konfirmasi"
              }
            />
          )}
          {order.discount > 0 && (
            <Row label="Diskon" value={`− ${formatRupiah(order.discount)}`} />
          )}
          <Row label="Total" value={formatRupiah(totals.total)} strong />
          <Row
            label="Pembayaran"
            value={PAYMENT_STATUS_LABEL[order.payment_status]}
          />
          {totals.paid > 0 && totals.due > 0 && (
            <Row label="Sisa tagihan" value={formatRupiah(totals.due)} />
          )}
        </dl>

        <h2 className="text-ink-soft mt-8 text-sm font-semibold">
          {order.fulfillment === "pickup" ? "Ambil sendiri" : "Diantar ke"}
        </h2>
        {order.fulfillment === "pickup" ? (
          <div className="mt-1">
            <p>
              {pickupAddress ?? "Alamat akan dikirim owner lewat WhatsApp."}
            </p>
            {po.pickup_time_note && (
              <p className="text-ink-soft">{po.pickup_time_note}</p>
            )}
            {pickupMapsUrl && (
              <a
                href={pickupMapsUrl}
                target="_blank"
                rel="noopener"
                className="text-accent mt-2 inline-flex items-center gap-1.5 font-semibold underline"
              >
                <MapPin aria-hidden className="size-4" />
                Buka di Google Maps
              </a>
            )}
          </div>
        ) : (
          <p className="mt-1">
            {order.address}
            {order.address_note && (
              <span className="text-ink-soft"> ({order.address_note})</span>
            )}
          </p>
        )}

        <dl className="mt-6 space-y-1.5">
          <Row label="Nama" value={order.customer_name} />
          {order.time_note && <Row label="Jam" value={order.time_note} />}
          {order.notes && <Row label="Catatan" value={order.notes} />}
        </dl>
        <p className="text-ink-soft mt-6 mb-8 text-sm">
          Simpan link halaman ini untuk melihat status pesanan kapan saja.
        </p>
      </div>
    </StoreShell>
  );
}

function Row({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div
      className={`flex gap-3 ${strong ? "border-line border-t pt-2 text-lg font-extrabold" : ""}`}
    >
      <dt className={`flex-1 ${strong ? "" : "text-ink-soft"}`}>{label}</dt>
      <dd className="text-right">{value}</dd>
    </div>
  );
}
