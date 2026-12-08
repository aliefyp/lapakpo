"use client";

import { pointMapsUrl, rowPoint } from "@/lib/domain/location";
import { useId, useState } from "react";
import Link from "next/link";
import {
  Bike,
  ChevronDown,
  FileText,
  MapPin,
  MessageCircle,
  Pencil,
  Store,
  StickyNote,
} from "lucide-react";
import { useChatHref } from "@/components/owner/chat-context";
import { PaymentButton } from "@/components/owner/payment-button";
import { ShippingButton } from "@/components/owner/shipping-button";
import { AdvanceButton } from "@/components/owner/status-button";
import { secondaryButton, textAction } from "@/components/owner/ui";
import { lineName } from "@/lib/domain/addons";
import { formatRupiah, formatShortDate } from "@/lib/domain/format";
import { shippingFree, shippingPending } from "@/lib/domain/shipping";
import { nextStatus, totalOf } from "@/lib/domain/kitchen";
import { PAYMENT_METHOD_LABEL } from "@/lib/domain/status";
import { displayWa } from "@/lib/domain/whatsapp";
import type { DashboardOrder } from "@/lib/owner";

/**
 * Satu pesanan di papan: ringkas sampai dibutuhkan. Yang tampil hanya siapa, apa, berapa, status
 * bayar (bisa diketuk untuk mencatat pembayaran) dan langkah berikutnya. Ketuk di mana saja pada
 * kartu untuk membuka detail di tempat: kode, cara terima, alamat, catatan, Chat, Ubah, Invoice.
 */
export function OrderCard({
  order,
  showDate = false,
}: {
  order: DashboardOrder;
  /** PO beberapa tanggal tanpa saringan tanggal: sebut tanggal pilihan pemesan. */
  showDate?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const chatHref = useChatHref();
  const detailId = useId();
  const next = nextStatus(order.status, order.fulfillment);
  const { total } = totalOf(order);
  const cancelled = order.status === "batal";
  const delivery = order.fulfillment === "delivery";
  const point = delivery ? rowPoint(order, "address") : null;
  const missingShipping = shippingPending(order);
  const freeShipping = shippingFree(order);
  const items = order.items
    .map((i) => `${lineName(i.product_name, i.addons)} ×${i.qty}`)
    .join(", ");

  return (
    <article
      className={cancelled ? "text-ink-soft" : ""}
      aria-label={`Pesanan ${order.code} dari ${order.customer_name}`}
    >
      <div className="relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2.5 p-4 transition-colors hover:bg-gray-50 @2xl:grid-cols-[minmax(0,1fr)_auto_auto] @2xl:gap-x-5 @2xl:px-5">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={detailId}
          onClick={() => setOpen((v) => !v)}
          className="group focus-visible:after:outline-accent col-start-1 row-start-1 -m-2 flex min-w-0 cursor-pointer items-center gap-2 rounded-xl p-2 text-left after:absolute after:inset-0 after:cursor-pointer focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2"
        >
          <span className="min-w-0 flex-1">
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="truncate font-semibold">
                {order.customer_name}
              </span>
              {order.notes && (
                <StickyNote
                  role="img"
                  aria-label="Ada catatan"
                  className="text-ink-soft size-3.5 shrink-0"
                />
              )}
            </span>
            <span className="text-ink-soft mt-0.5 block truncate text-sm">
              {showDate && order.delivery_date && (
                <span className="text-ink mr-3 font-medium">
                  {formatShortDate(order.delivery_date)}
                </span>
              )}
              {items}
            </span>
          </span>
          <ChevronDown
            aria-hidden
            className={`text-ink-soft size-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>

        <p className="col-start-2 row-start-1 self-start text-right font-semibold whitespace-nowrap tabular-nums @2xl:col-start-2 @2xl:self-center">
          {formatRupiah(total)}
        </p>

        {/* `relative` tanpa z-index: cukup untuk berada di atas area klik kartu (urutan DOM), dan tidak
            membuat stacking context yang mengurung panel bayar/ongkir/status (z-50) di bawah navigasi bawah. */}
        <div className="relative col-span-2 row-start-2 flex flex-wrap items-center gap-2 @2xl:col-span-1 @2xl:col-start-3 @2xl:row-start-1">
          {!cancelled && (
            <PaymentButton
              orderId={order.id}
              name={order.customer_name}
              total={total}
              payment={{
                payment_status: order.payment_status,
                paid_amount: order.paid_amount,
                payment_method: order.payment_method,
              }}
            />
          )}
          {missingShipping && (
            <ShippingButton
              orderId={order.id}
              name={order.customer_name}
              fee={order.shipping_fee}
              missing
            />
          )}
          {/* Di kartu sangat sempit (HP 320px) tombol ini turun ke barisnya sendiri. Di kartu lebar
              garis tipis memisahkan status (bayar, ongkir) dari langkah berikutnya. */}
          {next && (
            <span className="ml-auto flex items-center gap-3 @2xl:ml-1">
              <span
                aria-hidden
                className="bg-line hidden h-7 w-px @2xl:block"
              />
              <AdvanceButton
                orderId={order.id}
                name={order.customer_name}
                current={order.status}
                next={next}
              />
            </span>
          )}
        </div>
      </div>

      <div
        id={detailId}
        hidden={!open}
        className="border-rule mx-4 border-t pt-3 pb-4 text-sm @2xl:mx-5"
      >
        <dl className="grid gap-x-6 gap-y-2.5 @lg:grid-cols-2">
          <div className="@lg:col-span-2">
            <dt className="text-ink-soft text-xs">Pesanan</dt>
            <dd>
              <ul className="mt-0.5">
                {order.items.map((i, index) => (
                  <li key={index} className="tabular-nums">
                    {i.product_name}{" "}
                    <span className="text-ink-soft">×{i.qty}</span>
                    {i.addons && i.addons.length > 0 && (
                      <span className="text-ink-soft block pl-3 text-[0.8125rem]">
                        + {i.addons.map((a) => a.name).join(", ")}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
          <div>
            <dt className="text-ink-soft text-xs">Kode</dt>
            <dd className="font-medium tabular-nums">#{order.code}</dd>
          </div>
          <div>
            <dt className="text-ink-soft text-xs">Cara terima</dt>
            <dd className="flex items-center gap-1.5">
              {delivery ? (
                <Bike aria-hidden className="size-4" strokeWidth={1.75} />
              ) : (
                <Store aria-hidden className="size-4" strokeWidth={1.75} />
              )}
              {delivery ? "Diantar" : "Ambil sendiri"}
              {order.time_note && (
                <span className="text-ink-soft ml-2">{order.time_note}</span>
              )}
            </dd>
          </div>
          {delivery && (
            <div className="@lg:col-span-2">
              <dt className="text-ink-soft text-xs">Alamat</dt>
              <dd>
                {order.address}
                {order.address_note && (
                  <span className="text-ink-soft"> ({order.address_note})</span>
                )}
                {point && (
                  <a
                    href={pointMapsUrl(point)}
                    target="_blank"
                    rel="noopener"
                    className="text-ink-soft hover:text-ink ms-1.5 inline-flex items-center gap-1 text-sm font-medium underline"
                  >
                    <MapPin aria-hidden className="size-3.5" />
                    Titik lokasi
                  </a>
                )}
              </dd>
            </div>
          )}
          {order.notes && (
            <div className="@lg:col-span-2">
              <dt className="text-ink-soft text-xs">Catatan pemesan</dt>
              <dd>{order.notes}</dd>
            </div>
          )}
          {order.payment_method && (
            <div>
              <dt className="text-ink-soft text-xs">Dibayar lewat</dt>
              <dd>{PAYMENT_METHOD_LABEL[order.payment_method]}</dd>
            </div>
          )}
          {delivery && !cancelled && (
            <div>
              <dt className="text-ink-soft text-xs">Ongkir</dt>
              <dd>
                {missingShipping ? (
                  <span className="text-pill-warning-ink font-medium">
                    Belum diisi
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <span className="tabular-nums">
                      {freeShipping
                        ? "Gratis"
                        : formatRupiah(order.shipping_fee ?? 0)}
                    </span>
                    <ShippingButton
                      orderId={order.id}
                      name={order.customer_name}
                      fee={order.shipping_fee}
                      missing={false}
                    />
                  </span>
                )}
              </dd>
            </div>
          )}
        </dl>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <a
            href={chatHref(order)}
            target="_blank"
            rel="noopener"
            className={secondaryButton}
          >
            <MessageCircle aria-hidden className="size-4" />
            Chat {displayWa(order.customer_wa)}
            <span className="sr-only">
              {" "}
              {order.customer_name} di WhatsApp (tab baru)
            </span>
          </a>
          <Link href={`/dashboard/pesanan/${order.id}`} className={textAction}>
            <Pencil aria-hidden className="size-3.5" />
            Ubah
          </Link>
          <Link
            href={`/dashboard/pesanan/${order.id}/invoice`}
            aria-label={`Invoice ${order.customer_name}`}
            className={textAction}
          >
            <FileText aria-hidden className="size-3.5" />
            Invoice
          </Link>
        </div>
      </div>
    </article>
  );
}
