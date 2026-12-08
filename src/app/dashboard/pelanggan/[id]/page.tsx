import { Suspense } from "react";
import Link from "next/link";
import { rowPoint } from "@/lib/domain/location";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ChevronRight, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { ConfirmButton } from "@/components/owner/confirm-button";
import { CustomerForm } from "@/components/owner/customer-form";
import { OwnerPage } from "@/components/owner/owner-page";
import { FormSkeleton } from "@/components/owner/skeleton";
import {
  EmptyState,
  Pill,
  dangerAction,
  primaryButton,
} from "@/components/owner/ui";
import { formatOrderDate, formatRupiah } from "@/lib/domain/format";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/domain/status";
import { displayWa } from "@/lib/domain/whatsapp";
import { requireOwner } from "@/lib/owner";
import { versionKey } from "@/lib/version-key";
import { deleteCustomer, updateCustomer } from "../actions";

export const metadata: Metadata = {
  title: "Pelanggan · Lapak PO",
  robots: { index: false },
};

type Props = PageProps<"/dashboard/pelanggan/[id]">;

export default function CustomerPage({ params }: Props) {
  return (
    <OwnerPage title="Pelanggan" back="/dashboard/pelanggan">
      <Suspense fallback={<FormSkeleton />}>
        <Customer params={params} />
      </Suspense>
    </OwnerPage>
  );
}

async function Customer({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const { supabase, store } = await requireOwner();
  if (!store || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: customer } = await supabase
    .from("customers")
    .select(
      "id, wa, name, fulfillment, address, address_note, address_lat, address_lng, notes",
    )
    .eq("id", id)
    .eq("store_id", store.id)
    .maybeSingle();
  if (!customer) notFound();

  const { data: orders } = await supabase
    .from("orders")
    .select("id, code, status, total, created_at, pre_orders(title)")
    .eq("store_id", store.id)
    .eq("customer_wa", customer.wa)
    .order("created_at", { ascending: false })
    .limit(20);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-3">
        <h2 className="min-w-0 flex-1 truncate text-lg font-semibold">
          {customer.name}
        </h2>
        <Link
          href={`/dashboard/pesanan/baru?pelanggan=${customer.id}`}
          className={primaryButton}
        >
          <Plus aria-hidden className="size-4" />
          Catat pesanan
        </Link>
      </div>
      {customer.fulfillment && (
        <p className="text-ink-soft -mt-3 mb-6 text-sm">
          Pesanan terakhir:{" "}
          {customer.fulfillment === "delivery" ? "diantar" : "ambil sendiri"}.
        </p>
      )}

      <CustomerForm
        key={versionKey(customer)}
        action={updateCustomer.bind(null, customer.id)}
        waDisplay={displayWa(customer.wa)}
        initial={{
          name: customer.name,
          address: customer.address ?? "",
          address_note: customer.address_note ?? "",
          address_point: rowPoint(customer, "address"),
          notes: customer.notes ?? "",
        }}
        storePoint={rowPoint(store, "pickup")}
      />

      <section
        aria-labelledby="riwayat"
        className="border-line mt-8 border-t pt-6"
      >
        <h2 id="riwayat" className="font-semibold">
          Riwayat pesanan
        </h2>
        {!orders || orders.length === 0 ? (
          <div className="mt-3">
            <EmptyState
              compact
              level={3}
              icon={ShoppingBag}
              title="Belum ada pesanan"
            >
              Pesanan dari pelanggan ini tercatat di sini, termasuk pesanan
              manual.
            </EmptyState>
          </div>
        ) : (
          <ul className="divide-line mt-2 divide-y">
            {orders.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/dashboard/pesanan/${o.id}`}
                  className="group flex items-center gap-3 py-3"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {o.pre_orders?.title ?? "PO"}{" "}
                      <span className="text-ink-soft font-normal tabular-nums">
                        #{o.code}
                      </span>
                    </span>
                    <span className="text-ink-soft block text-[0.8125rem]">
                      {formatOrderDate(o.created_at, store.timezone)}
                    </span>
                  </span>
                  <span className="text-sm font-semibold tabular-nums">
                    {formatRupiah(o.total ?? 0)}
                  </span>
                  <Pill tone={o.status === "batal" ? "negative" : "neutral"}>
                    {ORDER_STATUS_LABEL[o.status as OrderStatus]}
                  </Pill>
                  <ChevronRight
                    aria-hidden
                    className="text-ink-soft size-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        aria-labelledby="hapus"
        className="border-line mt-8 border-t pt-6"
      >
        <h2 id="hapus" className="font-semibold">
          Hapus pelanggan
        </h2>
        <p className="text-ink-soft mt-1 mb-3 text-sm">
          Pesanannya tidak ikut terhapus. Bila nomor ini memesan lagi, ia muncul
          kembali sebagai pelanggan baru.
        </p>
        <ConfirmButton
          action={deleteCustomer.bind(null, customer.id)}
          label="Hapus pelanggan"
          question={`Hapus ${customer.name}?`}
          confirmLabel="Ya, hapus"
          icon={<Trash2 aria-hidden className="size-4" />}
          className={`${dangerAction} -ml-3`}
        />
      </section>
    </>
  );
}
