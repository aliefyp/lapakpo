import { Suspense } from "react";
import Link from "next/link";
import { rowPoint } from "@/lib/domain/location";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { Attribution } from "@/components/attribution";
import { textAction } from "@/components/owner/ui";
import { OrderEditor } from "@/components/owner/order-editor";
import { formatDateChoices } from "@/lib/domain/format";
import { localToday } from "@/lib/domain/schedule";
import { displayWa } from "@/lib/domain/whatsapp";
import { getEditorMenu, requireOwner } from "@/lib/owner";
import { createManualOrder } from "../actions";
import { FormSkeleton } from "@/components/owner/skeleton";

export const metadata: Metadata = {
  title: "Pesanan baru · Lapak PO",
  robots: { index: false },
};

type Props = PageProps<"/dashboard/pesanan/baru">;

export default function NewOrderPage({ searchParams }: Props) {
  return (
    <div className="flex flex-1 flex-col">
      <Suspense
        fallback={
          <div className="w-full max-w-xl px-4 pt-4 lg:px-8 lg:pt-6">
            <FormSkeleton fields={5} />
          </div>
        }
      >
        <NewOrder searchParams={searchParams} />
      </Suspense>
      <Attribution />
    </div>
  );
}

async function NewOrder({ searchParams }: Pick<Props, "searchParams">) {
  const params = await searchParams;
  const pick = (key: string) =>
    typeof params[key] === "string" ? (params[key] as string) : undefined;
  const { supabase, store } = await requireOwner();
  if (!store) notFound();

  const { data: preOrders } = await supabase
    .from("pre_orders")
    .select("id, title, status, delivery_date, delivery_dates")
    .eq("store_id", store.id)
    .order("created_at", { ascending: false });
  const pos = preOrders ?? [];
  // PO dari dashboard, atau PO yang sedang dibuka.
  const po =
    pos.find((p) => p.id === pick("po")) ??
    pos.find((p) => p.status === "open") ??
    pos[0];
  const back = po ? `/dashboard/po/${po.id}` : "/dashboard/po";
  // Dari tombol "Catat pesanan" di halaman Pelanggan: data pelanggan mengisi formulir.
  const customerId = pick("pelanggan");
  const { data: customer } =
    customerId && /^[0-9a-f-]{36}$/i.test(customerId)
      ? await supabase
          .from("customers")
          .select(
            "name, wa, fulfillment, address, address_note, address_lat, address_lng",
          )
          .eq("id", customerId)
          .eq("store_id", store.id)
          .maybeSingle()
      : { data: null };

  return (
    <main className="w-full max-w-xl flex-1 px-4 pt-4 lg:max-w-6xl lg:px-8 lg:pt-6">
      <Link href={back} className={`${textAction} -ml-3`}>
        <ArrowLeft aria-hidden className="size-4" />
        Kembali
      </Link>
      <h1 className="mt-2 mb-2 text-2xl leading-tight font-bold tracking-[-0.01em]">
        Pesanan manual
      </h1>
      <p className="text-ink-soft mb-6 text-sm">
        Untuk pesanan yang masuk lewat chat. Kuota dan batas waktu PO tidak
        membatasi pesanan ini.
      </p>
      {po ? (
        <OrderEditor
          key={po.id}
          action={createManualOrder}
          menu={await getEditorMenu(supabase, po.id)}
          submitLabel="Simpan pesanan"
          suggestCustomers
          cancelHref={back}
          dates={po.delivery_dates}
          storePoint={rowPoint(store, "pickup")}
          poPicker={{
            options: pos.map((p) => ({
              id: p.id,
              title: `${p.title} · Kirim ${formatDateChoices(p.delivery_dates)}`,
            })),
            value: po.id,
          }}
          initial={{
            customer_name: customer?.name ?? "",
            customer_wa: customer ? displayWa(customer.wa) : "",
            fulfillment: customer?.fulfillment ?? null,
            address: customer?.address ?? "",
            address_note: customer?.address_note ?? "",
            address_point: rowPoint(customer, "address"),
            // Tanggal terdekat yang belum lewat; owner bisa menggantinya.
            delivery_date:
              po.delivery_dates.find((d) => d >= localToday(store.timezone)) ??
              po.delivery_date,
            time_note: "",
            notes: "",
            internal_note: "",
            shipping_fee: null,
            discount: 0,
            status: "dikonfirmasi",
            payment_status: "belum_bayar",
            paid_amount: 0,
            payment_method: "",
            items: {},
          }}
        />
      ) : (
        <p className="font-semibold">Buat PO dulu sebelum menambah pesanan.</p>
      )}
    </main>
  );
}
