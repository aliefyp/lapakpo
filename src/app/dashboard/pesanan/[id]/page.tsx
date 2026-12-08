import { Suspense } from "react";
import Link from "next/link";
import { rowPoint } from "@/lib/domain/location";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, FileText } from "lucide-react";
import { Attribution } from "@/components/attribution";
import { textAction } from "@/components/owner/ui";
import { OrderEditor } from "@/components/owner/order-editor";
import { getEditorMenu, getOrderForEdit, requireOwner } from "@/lib/owner";
import { lineKey } from "@/lib/cart/lines";
import { displayWa } from "@/lib/domain/whatsapp";
import { updateOrder } from "../actions";
import { FormSkeleton } from "@/components/owner/skeleton";
import { versionKey } from "@/lib/version-key";

export const metadata: Metadata = {
  title: "Ubah pesanan · Lapak PO",
  robots: { index: false },
};

export default function EditOrderPage({
  params,
}: PageProps<"/dashboard/pesanan/[id]">) {
  return (
    <div className="flex flex-1 flex-col">
      <Suspense
        fallback={
          <div className="w-full max-w-xl px-4 pt-4 lg:px-8 lg:pt-6">
            <FormSkeleton fields={5} />
          </div>
        }
      >
        <EditOrder params={params} />
      </Suspense>
      <Attribution />
    </div>
  );
}

async function EditOrder({
  params,
}: {
  params: PageProps<"/dashboard/pesanan/[id]">["params"];
}) {
  const { id } = await params;
  const { supabase, store } = await requireOwner();
  if (!store) notFound();
  const order = await getOrderForEdit(supabase, store.id, id);
  if (!order) notFound();
  const menu = await getEditorMenu(supabase, order.pre_order_id, order.id);
  const back = `/dashboard/po/${order.pre_order_id}`;

  return (
    <main className="w-full max-w-xl flex-1 px-4 pt-4 lg:max-w-6xl lg:px-8 lg:pt-6">
      <div className="-mx-3 flex items-center justify-between">
        <Link href={back} className={textAction}>
          <ArrowLeft aria-hidden className="size-4" />
          Kembali
        </Link>
        <Link
          href={`/dashboard/pesanan/${order.id}/invoice`}
          className={textAction}
        >
          <FileText aria-hidden className="size-3.5" />
          Invoice
        </Link>
      </div>
      <h1 className="mt-2 text-2xl leading-tight font-bold tracking-[-0.01em]">
        #{order.code}
      </h1>
      <p className="text-ink-soft mt-1 mb-6 text-sm">
        {order.source === "manual" ? "Pesanan manual" : "Dari link toko"} untuk{" "}
        {order.pre_orders?.title}
      </p>
      <OrderEditor
        key={versionKey([order, menu])}
        action={updateOrder.bind(null, order.id)}
        menu={menu}
        legacy={order.order_items.map((i) => ({
          id: i.po_item_id,
          name: i.product_name,
          price: i.price,
        }))}
        knownAddons={order.order_items.flatMap((i) => i.addons)}
        submitLabel="Simpan perubahan"
        cancelHref={back}
        dates={order.pre_orders?.delivery_dates ?? [order.delivery_date]}
        storePoint={rowPoint(store, "pickup")}
        initial={{
          customer_name: order.customer_name,
          customer_wa: displayWa(order.customer_wa),
          fulfillment: order.fulfillment,
          address: order.address ?? "",
          address_note: order.address_note ?? "",
          address_point: rowPoint(order, "address"),
          delivery_date: order.delivery_date,
          time_note: order.time_note ?? "",
          notes: order.notes ?? "",
          internal_note: order.internal_note ?? "",
          shipping_fee: order.shipping_fee,
          discount: order.discount,
          status: order.status,
          payment_status: order.payment_status,
          paid_amount: order.paid_amount,
          payment_method: order.payment_method ?? "",
          items: Object.fromEntries(
            order.order_items.map((i) => [
              lineKey(
                i.po_item_id,
                i.addons.map((a) => a.id),
              ),
              i.qty,
            ]),
          ),
        }}
      />
    </main>
  );
}
