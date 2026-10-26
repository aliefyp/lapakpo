import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, TriangleAlert } from "lucide-react";
import { Attribution } from "@/components/attribution";
import { PrintButton } from "@/components/owner/print-button";
import { textAction } from "@/components/owner/ui";
import { formatDate, formatRupiah } from "@/lib/domain/format";
import { orderTotals } from "@/lib/domain/pricing";
import { localToday } from "@/lib/domain/schedule";
import {
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
} from "@/lib/domain/status";
import { displayWa } from "@/lib/domain/whatsapp";
import { getOrderForEdit, requireOwner } from "@/lib/owner";
import { storagePublicUrl } from "@/lib/supabase/public";

export const metadata: Metadata = {
  title: "Invoice · Larisin",
  robots: { index: false },
};

type Props = PageProps<"/dashboard/pesanan/[id]/invoice">;

const STAMP = {
  belum_bayar: "border-pill-negative-ink text-pill-negative-ink",
  dp: "border-pill-warning-ink text-pill-warning-ink",
  lunas: "border-pill-positive-ink text-pill-positive-ink",
} as const;

/**
 * Invoice satu pesanan, siap dicetak atau disimpan sebagai PDF lalu dikirim ke pemesan. Di layar
 * tampil sebagai kertas di atas meja; saat dicetak hanya kertasnya yang ikut.
 */
export default function InvoicePage({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-ink-soft p-4">Memuat invoice…</p>}>
      <Invoice params={params} />
    </Suspense>
  );
}

async function Invoice({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const { supabase, store } = await requireOwner();
  if (!store) notFound();
  const order = await getOrderForEdit(supabase, store.id, id);
  if (!order) notFound();

  const lines = order.order_items;
  const { subtotal, total, paid, due } = orderTotals({
    lines,
    shippingFee: order.shipping_fee,
    discount: order.discount,
    paymentStatus: order.payment_status,
    paidAmount: order.paid_amount,
  });
  const delivery = order.fulfillment === "delivery";
  const cancelled = order.status === "batal";
  const missingShipping = delivery && order.shipping_fee === 0 && !cancelled;
  const logo = storagePublicUrl(store.logo_path);
  const issued = localToday(store.timezone, new Date(order.created_at));
  const back = `/dashboard/po/${order.pre_order_id}`;

  return (
    <main className="flex-1 px-4 pt-5 pb-10 lg:px-8 lg:pt-8 print:p-0">
      <div className="mx-auto max-w-[52rem] print:hidden">
        <div className="-mx-3 flex items-center justify-between gap-2">
          <Link href={back} className={textAction}>
            <ArrowLeft aria-hidden className="size-4" />
            Kembali
          </Link>
          <Link href={`/dashboard/pesanan/${order.id}`} className={textAction}>
            Ubah pesanan
          </Link>
        </div>
        <div className="mt-3 mb-5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <PrintButton />
          <p className="text-ink-soft max-w-[48ch] text-sm">
            Untuk dikirim lewat WhatsApp, pilih &ldquo;Simpan sebagai PDF&rdquo;
            di jendela cetak.
          </p>
        </div>
        {missingShipping && (
          <p className="bg-pill-warning text-pill-warning-ink mb-5 flex items-start gap-2 rounded-2xl px-4 py-3 text-sm">
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span>
              Ongkir belum diisi, jadi total di invoice belum termasuk ongkir.{" "}
              <Link
                href={`/dashboard/pesanan/${order.id}`}
                className="font-semibold underline underline-offset-2"
              >
                Isi ongkir
              </Link>
            </span>
          </p>
        )}
      </div>

      <article
        aria-label={`Invoice #${order.code}`}
        className="bg-ground mx-auto max-w-[52rem] rounded-2xl p-6 [print-color-adjust:exact] sm:p-10 print:max-w-none print:rounded-none print:border-0 print:p-0"
      >
        <header className="flex flex-col-reverse gap-6 sm:flex-row sm:items-start sm:justify-between print:flex-row print:items-start print:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            {logo && (
              // eslint-disable-next-line @next/next/no-img-element -- logo dari Supabase Storage
              <img
                src={logo}
                alt=""
                className="border-line size-12 shrink-0 rounded-lg border object-cover"
              />
            )}
            <div className="min-w-0 text-sm">
              <p className="text-lg leading-tight font-semibold">
                {store.name}
              </p>
              {store.pickup_address && (
                <p className="text-ink-soft mt-1 max-w-[36ch]">
                  {store.pickup_address}
                </p>
              )}
              <p className="text-ink-soft mt-0.5 tabular-nums">
                WA {displayWa(store.wa_number)}
              </p>
            </div>
          </div>
          <div className="sm:text-right print:text-right">
            <h1 className="text-[1.75rem] leading-none font-bold tracking-[-0.02em]">
              Invoice
            </h1>
            <p className="mt-1.5 text-sm font-medium tabular-nums">
              #{order.code}
            </p>
          </div>
        </header>

        {cancelled && (
          <p className="border-pill-negative-ink text-pill-negative-ink mt-6 rounded-lg border-2 px-3 py-2 text-center text-sm font-semibold">
            Pesanan ini dibatalkan
          </p>
        )}

        <dl className="border-rule mt-8 grid grid-cols-2 gap-x-6 gap-y-5 border-t pt-6 text-sm sm:grid-cols-4 print:grid-cols-4">
          <div className="col-span-2">
            <dt className="text-ink-soft text-xs">Ditagihkan kepada</dt>
            <dd className="mt-1">
              <span className="block font-semibold">{order.customer_name}</span>
              <span className="block tabular-nums">
                {displayWa(order.customer_wa)}
              </span>
              {delivery && order.address && (
                <span className="text-ink-soft mt-0.5 block max-w-[40ch]">
                  {order.address}
                  {order.address_note && ` (${order.address_note})`}
                </span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-ink-soft text-xs">Tanggal pesan</dt>
            <dd className="mt-1 font-medium">
              {formatDate(issued, { weekday: false })}
            </dd>
          </div>
          <div>
            <dt className="text-ink-soft text-xs">
              {delivery ? "Diantar" : "Diambil"}
            </dt>
            <dd className="mt-1 font-medium">
              {formatDate(order.delivery_date, { weekday: false })}
              {order.time_note && (
                <span className="text-ink-soft block font-normal">
                  {order.time_note}
                </span>
              )}
            </dd>
          </div>
        </dl>

        <table className="mt-8 w-full text-sm">
          <caption className="sr-only">Rincian pesanan</caption>
          <thead>
            <tr className="border-ink text-ink-soft border-b text-xs">
              <th scope="col" className="pb-2 text-left font-medium">
                Menu
              </th>
              <th scope="col" className="w-16 pb-2 text-right font-medium">
                Jumlah
              </th>
              <th
                scope="col"
                className="hidden w-28 pb-2 text-right font-medium sm:table-cell print:table-cell"
              >
                Harga
              </th>
              <th scope="col" className="w-28 pb-2 text-right font-medium">
                Jumlah harga
              </th>
            </tr>
          </thead>
          <tbody className="divide-rule divide-y">
            {lines.map((line) => (
              <tr key={line.po_item_id} className="align-top">
                <td className="py-3 pr-3">
                  {line.product_name}
                  <span className="text-ink-soft block text-xs tabular-nums sm:hidden print:hidden">
                    {formatRupiah(line.price)} / porsi
                  </span>
                </td>
                <td className="py-3 text-right tabular-nums">{line.qty}</td>
                <td className="hidden py-3 text-right tabular-nums sm:table-cell print:table-cell">
                  {formatRupiah(line.price)}
                </td>
                <td className="py-3 text-right tabular-nums">
                  {formatRupiah(line.price * line.qty)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="border-ink mt-1 flex flex-col gap-6 border-t pt-4 sm:flex-row sm:items-start sm:justify-between print:flex-row print:items-start print:justify-between">
          <div className="text-sm sm:max-w-[40ch]">
            {!cancelled && (
              <p
                className={`inline-block rounded-md border-2 px-2.5 py-1 text-sm font-bold tracking-wide uppercase ${STAMP[order.payment_status]}`}
              >
                {PAYMENT_STATUS_LABEL[order.payment_status]}
              </p>
            )}
            {order.payment_method && (
              <p className="text-ink-soft mt-2">
                Dibayar lewat {PAYMENT_METHOD_LABEL[order.payment_method]}
              </p>
            )}
            {order.notes && (
              <p className="mt-4">
                <span className="text-ink-soft block text-xs">
                  Catatan pemesan
                </span>
                {order.notes}
              </p>
            )}
          </div>

          <dl className="grid w-full grid-cols-[1fr_auto] items-baseline gap-y-1.5 text-sm tabular-nums sm:w-72 print:w-72">
            <dt className="text-ink-soft">Subtotal</dt>
            <dd className="text-right">{formatRupiah(subtotal)}</dd>
            {delivery && (
              <>
                <dt className="text-ink-soft">Ongkir</dt>
                <dd className="text-right">
                  {missingShipping ? (
                    <span className="text-ink-soft">Belum diisi</span>
                  ) : (
                    formatRupiah(order.shipping_fee)
                  )}
                </dd>
              </>
            )}
            {order.discount > 0 && (
              <>
                <dt className="text-ink-soft">Diskon</dt>
                <dd className="text-right">−{formatRupiah(order.discount)}</dd>
              </>
            )}
            <dt className="border-rule mt-1.5 border-t pt-2.5 font-semibold">
              Total
            </dt>
            <dd className="border-rule mt-1.5 border-t pt-2.5 pl-6 text-right text-base font-semibold">
              {formatRupiah(total)}
            </dd>
            {!cancelled && paid > 0 && (
              <>
                <dt className="text-ink-soft">Sudah dibayar</dt>
                <dd className="text-right">−{formatRupiah(paid)}</dd>
              </>
            )}
            {!cancelled && (
              <>
                <dt className="font-semibold">Sisa tagihan</dt>
                <dd className="text-right font-semibold">
                  {formatRupiah(due)}
                </dd>
              </>
            )}
          </dl>
        </div>

        <footer className="border-rule mt-10 border-t pt-4">
          <p className="text-sm">Terima kasih sudah memesan di {store.name}.</p>
          <div className="-mx-4 -mb-6 [&_footer]:text-left">
            <Attribution />
          </div>
        </footer>
      </article>
    </main>
  );
}
