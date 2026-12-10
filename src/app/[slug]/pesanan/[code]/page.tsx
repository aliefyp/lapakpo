import QRCode from "qrcode";
import { Alert } from "@/components/alert";
import { dynamicQris, parseQris } from "@/lib/domain/qris";
import { pickupLocation, pointMapsUrl, rowPoint } from "@/lib/domain/location";
import { Suspense } from "react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CheckCircle2, MapPin, MessageCircle } from "lucide-react";
import { ClearCart } from "@/components/store/clear-cart";
import { StoreShell } from "@/components/store/store-shell";
import { StoreSkeleton } from "@/components/store/skeleton";
import { unitPrice } from "@/lib/domain/addons";
import {
  shippingFree,
  shippingPending as shippingPending_,
} from "@/lib/domain/shipping";
import { CopyText } from "@/components/store/copy-text";
import { SavePdfButton } from "@/components/store/save-pdf-button";
import { formatDate, formatRupiah } from "@/lib/domain/format";
import { orderTotals } from "@/lib/domain/pricing";
import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/domain/status";
import { displayWa, orderMessage, waLink } from "@/lib/domain/whatsapp";
import { getOrderForCustomer } from "@/lib/orders";

type Props = PageProps<"/[slug]/pesanan/[code]">;

export const metadata: Metadata = {
  title: "Pesanan · Lapak PO",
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
  const { address: pickupAddress, mapsUrl: pickupMapsUrl } = pickupLocation(
    po,
    store,
  );
  const deliveryPoint = rowPoint(order, "address");
  const totals = orderTotals({
    lines: items,
    shippingFee: order.shipping_fee,
    discount: order.discount,
    paymentStatus: order.payment_status,
    paidAmount: order.paid_amount,
  });

  // PO dinamis: ongkir diisi owner sesudah pesanan masuk lalu dikabari lewat WhatsApp.
  // PO flat: ongkir sudah tercatat saat checkout (0 = gratis).
  const shippingPending = shippingPending_(order);
  const freeShipping = shippingFree(order);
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
    addressPoint: deliveryPoint,
    pickupAddress,
    timeNote: order.time_note,
    notes: order.notes,
    items: items.map((i) => ({
      name: i.product_name,
      qty: i.qty,
      price: i.price,
      addons: i.addons,
    })),
    subtotal: order.subtotal,
    shipping: shippingPending
      ? "pending"
      : freeShipping
        ? "free"
        : order.fulfillment === "delivery"
          ? (order.shipping_fee ?? undefined)
          : undefined,
    orderUrl,
  });
  const justPlaced = baru === "1";
  const showPayment =
    Boolean(store.payment_info || store.qrisUrl) &&
    // Selama ongkir menyusul, total belum pasti: pemesan belum diminta membayar.
    !shippingPending &&
    order.payment_status !== "lunas" &&
    order.status !== "batal";
  // QRIS dengan nominal tagihan terisi. Bagian Cara bayar tidak tampil selama ongkir menyusul.
  const qrisPayload =
    store.payment_qris_payload && totals.due > 0 && !shippingPending
      ? dynamicQris(store.payment_qris_payload, totals.due)
      : null;
  const qrisInfo = store.payment_qris_payload
    ? parseQris(store.payment_qris_payload)
    : null;
  const qrisImage = qrisPayload
    ? await QRCode.toDataURL(qrisPayload, {
        margin: 2,
        width: 512,
        errorCorrectionLevel: "M",
      })
    : null;
  const paymentLines = (store.payment_info ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <StoreShell store={store}>
      {justPlaced && <ClearCart poId={order.pre_order_id} />}
      {/* Cetak/PDF: banner gelap tema menjadi judul tanpa latar (peramban membuang warna latar), dan
          tanpa lebar penuh layar supaya isinya sejajar dengan bagian bawahnya. */}
      <section className="t-banner t-bleed border-line py-5 print:mx-0! print:rounded-none! print:border-b print:bg-transparent! print:py-3 print:text-black!">
        <div className="px-4 md:mx-auto md:max-w-lg print:mx-0 print:max-w-none">
          <p className="flex items-center gap-2 font-semibold">
            <CheckCircle2 aria-hidden className="size-5" />
            {justPlaced
              ? "Pesanan tercatat"
              : `Status: ${ORDER_STATUS_LABEL[order.status]}`}
          </p>
          <h1 className="t-display mt-2 text-[2.75rem]">#{order.code}</h1>
          <p className="mt-3 font-medium">{po.title}</p>
          <p className="font-medium">{formatDate(order.delivery_date)}</p>
        </div>
      </section>

      <div className="px-4 pt-5">
        {justPlaced && (
          <div className="t-panel p-4">
            <p className="text-lg font-bold">
              Satu langkah lagi: kirim pesanan ke WhatsApp {store.name}
            </p>
            <p className="text-ink-soft mt-1">
              {/* Sebut hanya yang memang masih menunggu owner. */}
              Owner akan mengonfirmasi{" "}
              {[
                "pesanan",
                shippingPending && "ongkir",
                !showPayment && "cara bayar",
              ]
                .filter(Boolean)
                .join(", ")
                .replace(/, ([^,]*)$/, " dan $1")}{" "}
              lewat chat.
            </p>
          </div>
        )}
        {/* Mengirim rincian ke owner hanya berarti selama pesanan belum dikonfirmasi. Sesudah itu
            (mis. link dari chat owner) cukup tombol tanya yang tenang. */}
        {justPlaced || order.status === "baru" ? (
          <a
            href={waLink(store.wa_number, message)}
            className="t-btn mt-4 flex h-14 items-center justify-center gap-2 text-lg print:hidden"
          >
            <MessageCircle aria-hidden className="size-5" />
            Kirim ke WhatsApp owner
          </a>
        ) : (
          <a
            href={waLink(
              store.wa_number,
              `Halo ${store.name}, saya mau tanya soal pesanan *#${order.code}*.`,
            )}
            className="t-btn-line mt-4 flex h-12 items-center justify-center gap-2 print:hidden"
          >
            <MessageCircle aria-hidden className="size-5" />
            Tanya owner via WhatsApp
          </a>
        )}

        <SavePdfButton filename={`Pesanan ${order.code} - ${store.name}`} />

        <h2 className="text-ink-soft mt-8 text-sm font-semibold">
          Rincian pesanan
        </h2>
        <ul className="border-line mt-2 space-y-1.5 border-b pb-3">
          {items.map((i) => (
            <li key={i.id} className="flex gap-3">
              <span className="min-w-0 flex-1">
                {i.product_name}{" "}
                <span className="text-ink-soft">× {i.qty}</span>
                {i.addons.length > 0 && (
                  <span className="text-ink-soft block text-sm">
                    + {i.addons.map((a) => a.name).join(", ")}
                  </span>
                )}
              </span>
              <span className="tabular-nums">
                {formatRupiah(unitPrice(i) * i.qty)}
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
                order.shipping_fee
                  ? formatRupiah(order.shipping_fee)
                  : freeShipping
                    ? "Gratis"
                    : "Diinfokan via WA"
              }
            />
          )}
          {order.discount > 0 && (
            <Row label="Diskon" value={`− ${formatRupiah(order.discount)}`} />
          )}
          <Row
            label={shippingPending ? "Total sementara" : "Total"}
            value={formatRupiah(totals.total)}
            strong
          />
          <Row
            label="Pembayaran"
            value={PAYMENT_STATUS_LABEL[order.payment_status]}
          />
          {totals.paid > 0 && (
            <Row
              label="Sudah dibayar"
              value={`− ${formatRupiah(totals.paid)}`}
            />
          )}
          {totals.paid > 0 && totals.due > 0 && (
            <Row label="Sisa tagihan" value={formatRupiah(totals.due)} />
          )}
        </dl>
        {shippingPending && (
          <Alert
            surface="store"
            tone="warning"
            title="Ongkir belum dihitung"
            className="mt-3"
          >
            {store.name} akan menginfokan ongkir dan total akhirnya lewat
            WhatsApp ke{" "}
            <span className="whitespace-nowrap">
              {displayWa(order.customer_wa)}
            </span>
            . Tunggu kabar itu sebelum membayar. Cara bayar dan QRIS muncul di
            halaman ini setelah ongkir dikonfirmasi.
          </Alert>
        )}

        {showPayment && (
          <section
            aria-labelledby="cara-bayar"
            className="t-panel print:border-line mt-6 p-4 print:mt-4 print:break-inside-avoid print:border-t print:bg-transparent! print:p-0! print:pt-3!"
          >
            <h2 id="cara-bayar" className="t-heading text-lg">
              Cara bayar
            </h2>
            {totals.due > 0 && (
              <dl className="mt-3 flex items-baseline justify-between gap-3">
                <dt className="text-ink-soft">
                  {totals.paid > 0 ? "Sisa tagihan" : "Total tagihan"}
                </dt>
                <dd className="t-heading text-2xl tabular-nums">
                  {formatRupiah(totals.due)}
                </dd>
              </dl>
            )}

            {(qrisImage || store.qrisUrl) && (
              <div className="border-line mt-4 border-t pt-4 print:break-inside-avoid">
                <h3 className="flex flex-wrap items-center gap-2 font-semibold">
                  <span className="inline-flex items-center rounded border-2 border-current px-1.5 py-0.5 text-[0.6875rem] leading-none font-extrabold tracking-[0.14em]">
                    QRIS
                  </span>
                  Bayar dengan QRIS
                </h3>
                <p className="mt-2 text-sm">
                  <span className="font-semibold">
                    {qrisInfo?.merchant ?? store.name}
                  </span>
                  {qrisInfo?.nmid && (
                    <span className="text-ink-soft mt-0.5 block text-xs tabular-nums">
                      NMID {qrisInfo.nmid}
                    </span>
                  )}
                </p>
                {qrisImage ? (
                  <figure className="mt-3">
                    {/* eslint-disable-next-line @next/next/no-img-element -- QR dibuat di server dari QRIS toko */}
                    <img
                      src={qrisImage}
                      alt={`QRIS ${store.name}, nominal ${formatRupiah(totals.due)}`}
                      className="mx-auto w-full max-w-64 rounded-xl bg-white p-1 print:max-w-40"
                    />
                    <figcaption className="mt-2 text-center text-sm">
                      <p className="text-ink-soft">
                        Nominal sudah terisi. Scan dengan m-banking atau
                        e-wallet apa saja.
                      </p>
                      {store.qrisUrl && (
                        <a
                          href={store.qrisUrl}
                          target="_blank"
                          rel="noopener"
                          className="text-accent mt-1 inline-block font-semibold underline print:hidden"
                        >
                          Kode tidak terbaca? Buka QRIS toko
                        </a>
                      )}
                    </figcaption>
                  </figure>
                ) : (
                  <figure className="mt-3">
                    {/* eslint-disable-next-line @next/next/no-img-element -- QRIS dari Supabase Storage */}
                    <img
                      src={store.qrisUrl!}
                      alt={`QRIS ${store.name}`}
                      className="mx-auto w-full max-w-64 rounded-xl bg-white p-2 print:max-w-40"
                    />
                    <figcaption className="mt-2 text-center text-sm">
                      <p className="text-ink-soft">
                        Scan, lalu ketik nominal{" "}
                        {totals.due > 0 ? formatRupiah(totals.due) : "tagihan"}{" "}
                        sendiri.
                      </p>
                      <a
                        href={store.qrisUrl!}
                        target="_blank"
                        rel="noopener"
                        download
                        className="text-accent mt-1 inline-block font-semibold underline print:hidden"
                      >
                        Buka gambar QRIS
                      </a>
                    </figcaption>
                  </figure>
                )}
              </div>
            )}

            {paymentLines.length > 0 && (
              <div className="border-line mt-4 border-t pt-4 print:break-inside-avoid">
                <h3 className="font-semibold">
                  {qrisImage || store.qrisUrl
                    ? "Atau transfer manual"
                    : "Transfer ke"}
                </h3>
                <ul className="mt-2 space-y-2">
                  {paymentLines.map((line, index) => {
                    // Nomor rekening/e-wallet di baris ini (6+ digit, boleh berspasi/strip).
                    const number = line.match(/\d[\d\s-]{4,}\d/)?.[0];
                    return (
                      <li key={index} className="flex items-center gap-3">
                        <span className="min-w-0 flex-1 font-medium [overflow-wrap:anywhere]">
                          {line}
                        </span>
                        {number && (
                          <CopyText
                            text={number.replace(/[\s-]/g, "")}
                            label={`Salin ${number}`}
                          />
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            <p className="border-line text-ink-soft mt-4 flex items-start gap-2 border-t pt-4 text-sm">
              <MessageCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>
                Sesudah membayar, kirim bukti ke WhatsApp {store.name}.
              </span>
            </p>
          </section>
        )}

        <div className="print:break-inside-avoid">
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
              {deliveryPoint && (
                <a
                  href={pointMapsUrl(deliveryPoint)}
                  target="_blank"
                  rel="noopener"
                  className="text-accent mt-2 flex w-fit items-center gap-1.5 font-semibold underline"
                >
                  <MapPin aria-hidden className="size-4" />
                  Lihat titik lokasi
                </a>
              )}
            </p>
          )}
        </div>

        <dl className="mt-6 space-y-1.5">
          <Row label="Nama" value={order.customer_name} />
          {order.time_note && <Row label="Jam" value={order.time_note} />}
          {order.notes && <Row label="Catatan" value={order.notes} />}
        </dl>
        <p className="text-ink-soft mt-6 mb-8 text-sm print:hidden">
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
      className={`flex gap-3 ${strong ? "t-price border-line border-t pt-2 text-lg" : ""}`}
    >
      <dt className={`flex-1 ${strong ? "" : "text-ink-soft"}`}>{label}</dt>
      <dd className="text-right">{value}</dd>
    </div>
  );
}
