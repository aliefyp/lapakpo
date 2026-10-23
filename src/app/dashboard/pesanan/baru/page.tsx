import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { Attribution } from "@/components/attribution";
import { OrderEditor } from "@/components/owner/order-editor";
import { addDays, localToday } from "@/lib/domain/schedule";
import { getEditorMenu, requireOwner } from "@/lib/owner";
import { createManualOrder } from "../actions";

export const metadata: Metadata = {
  title: "Pesanan baru · Larisin",
  robots: { index: false },
};

type Props = PageProps<"/dashboard/pesanan/baru">;

export default function NewOrderPage({ searchParams }: Props) {
  return (
    <div className="bg-ground text-ink flex min-h-dvh flex-col">
      <Suspense fallback={<p className="text-ink-soft p-4">Memuat…</p>}>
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
    .select("id, title, status, date_mode, fixed_date")
    .eq("store_id", store.id)
    .order("created_at", { ascending: false });
  const pos = preOrders ?? [];
  const po =
    pos.find((p) => p.id === pick("po")) ??
    pos.find((p) => p.status === "open") ??
    pos[0];
  const requestedDate = pick("tanggal");
  const date =
    requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate)
      ? requestedDate
      : po?.date_mode === "fixed" && po.fixed_date
        ? po.fixed_date
        : addDays(localToday(store.timezone), 1);
  const back = `/dashboard?tanggal=${date}`;

  return (
    <main className="mx-auto w-full max-w-lg flex-1 px-4 pt-3">
      <Link
        href={back}
        className="text-ink-soft -ml-2 inline-flex h-10 items-center gap-1.5 rounded-md px-2 font-semibold"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Kembali
      </Link>
      <h1 className="mt-2 mb-2 text-3xl leading-none font-extrabold uppercase [font-stretch:75%]">
        Pesanan manual
      </h1>
      <p className="text-ink-soft mb-6">
        Untuk pesanan yang masuk lewat chat. Kuota dan batas waktu PO tidak
        membatasi pesanan ini.
      </p>
      {po ? (
        <OrderEditor
          key={po.id}
          action={createManualOrder}
          menu={await getEditorMenu(supabase, po.id, date)}
          submitLabel="Simpan pesanan"
          cancelHref={back}
          poPicker={{
            options: pos.map((p) => ({ id: p.id, title: p.title })),
            value: po.id,
          }}
          initial={{
            customer_name: "",
            customer_wa: "",
            fulfillment: null,
            address: "",
            address_note: "",
            delivery_date: date,
            time_note: "",
            notes: "",
            internal_note: "",
            shipping_fee: 0,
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
