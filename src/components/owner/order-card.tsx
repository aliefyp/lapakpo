import Link from "next/link";
import { Bike, MessageCircle, Pencil, Store, Undo2 } from "lucide-react";
import { setOrderStatus } from "@/app/dashboard/actions";
import { StatusSubmit } from "@/components/owner/status-button";
import { formatRupiah } from "@/lib/domain/format";
import { nextStatus, previousStatus, totalOf } from "@/lib/domain/kitchen";
import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/domain/status";
import { waLink } from "@/lib/domain/whatsapp";
import type { DashboardOrder } from "@/lib/owner";

const PAYMENT_STYLE = {
  belum_bayar: "border-danger text-danger",
  dp: "border-ink text-ink",
  lunas: "border-line bg-field text-ink-soft",
} as const;

export function OrderCard({ order }: { order: DashboardOrder }) {
  const next = nextStatus(order.status, order.fulfillment);
  const previous = previousStatus(order.status, order.fulfillment);
  const { total, due } = totalOf(order);
  const cancelled = order.status === "batal";

  return (
    <article
      className={`border-line bg-ground rounded-md border p-4 ${cancelled ? "text-ink-soft" : ""}`}
      aria-label={`Pesanan ${order.code} dari ${order.customer_name}`}
    >
      <div className="flex items-baseline gap-2">
        <h3 className="min-w-0 flex-1 truncate text-lg font-bold">
          {order.customer_name}
        </h3>
        <span className="text-ink-soft text-sm">#{order.code}</span>
      </div>
      <p className="mt-1">
        {order.items.map((i) => `${i.product_name} ×${i.qty}`).join(", ")}
      </p>
      {order.notes && (
        <p className="text-ink-soft mt-1 text-sm">Catatan: {order.notes}</p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="text-ink-soft inline-flex items-center gap-1">
          {order.fulfillment === "delivery" ? (
            <Bike aria-hidden className="size-4" />
          ) : (
            <Store aria-hidden className="size-4" />
          )}
          {order.fulfillment === "delivery" ? "Antar" : "Ambil"}
          {order.time_note && ` · ${order.time_note}`}
        </span>
        {!cancelled && (
          <span
            className={`rounded-sm border px-1.5 font-semibold ${PAYMENT_STYLE[order.payment_status]}`}
          >
            {PAYMENT_STATUS_LABEL[order.payment_status]}
            {order.payment_status === "dp" &&
              due > 0 &&
              ` · sisa ${formatRupiah(due)}`}
          </span>
        )}
        <span className="ml-auto text-lg font-extrabold [font-stretch:75%] tabular-nums">
          {formatRupiah(total)}
        </span>
      </div>
      {order.fulfillment === "delivery" &&
        order.shipping_fee === 0 &&
        !cancelled && (
          <p className="text-danger mt-1 text-sm font-medium">
            Ongkir belum diisi
          </p>
        )}
      <div className="mt-3 flex gap-2">
        {next && (
          <form
            action={setOrderStatus.bind(null, order.id, next)}
            className="flex flex-1"
          >
            <StatusSubmit>Tandai {ORDER_STATUS_LABEL[next]}</StatusSubmit>
          </form>
        )}
        <a
          href={waLink(order.customer_wa)}
          aria-label={`Chat ${order.customer_name} di WhatsApp`}
          className="border-accent text-accent inline-flex h-11 items-center justify-center gap-1.5 rounded-md border-2 px-3 font-bold"
        >
          <MessageCircle aria-hidden className="size-5" />
          Chat
        </a>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-2">
        <Link
          href={`/dashboard/pesanan/${order.id}`}
          className="text-ink-soft hover:bg-field -ml-2 inline-flex h-10 items-center gap-1.5 rounded-md px-2 text-sm font-semibold"
        >
          <Pencil aria-hidden className="size-4" />
          Ubah
        </Link>
        {previous && (
          <form action={setOrderStatus.bind(null, order.id, previous)}>
            <button
              type="submit"
              className="text-ink-soft hover:bg-field inline-flex h-10 items-center gap-1.5 rounded-md px-2 text-sm font-semibold"
            >
              <Undo2 aria-hidden className="size-4" />
              Kembalikan ke {ORDER_STATUS_LABEL[previous]}
            </button>
          </form>
        )}
      </div>
    </article>
  );
}
