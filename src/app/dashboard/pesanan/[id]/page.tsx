import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { Attribution } from "@/components/attribution";
import { OrderEditor } from "@/components/owner/order-editor";
import { getEditorMenu, getOrderForEdit, requireOwner } from "@/lib/owner";
import { displayWa } from "@/lib/domain/whatsapp";
import { updateOrder } from "../actions";

export const metadata: Metadata = {
  title: "Ubah pesanan · Larisin",
  robots: { index: false },
};

export default function EditOrderPage({
  params,
}: PageProps<"/dashboard/pesanan/[id]">) {
  return (
    <div className="bg-ground text-ink flex min-h-dvh flex-col">
      <Suspense fallback={<p className="text-ink-soft p-4">Memuat pesanan…</p>}>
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
  const menu = await getEditorMenu(
    supabase,
    order.pre_order_id,
    order.delivery_date,
    order.id,
  );
  const back = `/dashboard?tanggal=${order.delivery_date}`;

  return (
    <main className="mx-auto w-full max-w-lg flex-1 px-4 pt-3">
      <Link
        href={back}
        className="text-ink-soft -ml-2 inline-flex h-10 items-center gap-1.5 rounded-md px-2 font-semibold"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Kembali
      </Link>
      <h1 className="mt-2 text-3xl leading-none font-extrabold uppercase [font-stretch:75%]">
        #{order.code}
      </h1>
      <p className="text-ink-soft mt-2 mb-6">
        {order.pre_orders?.title} ·{" "}
        {order.source === "manual" ? "pesanan manual" : "dari link toko"}
      </p>
      <OrderEditor
        action={updateOrder.bind(null, order.id)}
        menu={menu}
        legacy={order.order_items.map((i) => ({
          id: i.po_item_id,
          name: i.product_name,
          price: i.price,
        }))}
        submitLabel="Simpan perubahan"
        cancelHref={back}
        initial={{
          customer_name: order.customer_name,
          customer_wa: displayWa(order.customer_wa),
          fulfillment: order.fulfillment,
          address: order.address ?? "",
          address_note: order.address_note ?? "",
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
            order.order_items.map((i) => [i.po_item_id, i.qty]),
          ),
        }}
      />
    </main>
  );
}
