"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import {
  Bike,
  ListChecks,
  MessageCircle,
  Pencil,
  Store,
  X,
} from "lucide-react";
import {
  advanceOrders,
  markOrdersPaid,
  restorePayments,
  restoreStatuses,
  setOrdersStatus,
} from "@/app/dashboard/actions";
import { useChatHref } from "@/components/owner/chat-context";
import { PaymentButton } from "@/components/owner/payment-button";
import { useToast } from "@/components/owner/toast";
import { Pill, card } from "@/components/owner/ui";
import { lineName } from "@/lib/domain/addons";
import { formatRupiah } from "@/lib/domain/format";
import { nextStatus, totalOf } from "@/lib/domain/kitchen";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/domain/status";
import type { DashboardOrder } from "@/lib/owner";

const FAILED = "Perubahan belum tersimpan. Periksa sinyal, lalu coba lagi.";

const STATUS_TONE = {
  baru: "warning",
  dikonfirmasi: "neutral",
  diproses: "neutral",
  siap: "positive",
  dikirim: "positive",
  selesai: "positive",
  batal: "negative",
} as const;

const th = "px-3 py-2.5 text-left text-xs font-semibold text-ink-soft";
const td = "px-3 py-3 align-middle";

/**
 * Daftar pesanan sebagai tabel, dengan kotak centang untuk aksi massal: majukan status, ubah
 * status ke pilihan, dan tandai lunas. Setiap aksi massal bisa diurungkan dari pesannya.
 */
export function OrdersTable({ orders }: { orders: DashboardOrder[] }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, start] = useTransition();
  const toast = useToast();
  const chatHref = useChatHref();
  const all = useRef<HTMLInputElement>(null);

  // Pilihan hanya berlaku untuk baris yang sedang tampil (filter dan pencarian bisa mengubahnya).
  const chosen = orders.filter((o) => selected.has(o.id));
  const allChecked = orders.length > 0 && chosen.length === orders.length;
  useEffect(() => {
    if (all.current)
      all.current.indeterminate = chosen.length > 0 && !allChecked;
  });

  const toggle = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const clear = () => setSelected(new Set());
  const ids = chosen.map((o) => o.id);

  const canAdvance = chosen.filter((o) => nextStatus(o.status, o.fulfillment));
  const canPay = chosen.filter(
    (o) => o.status !== "batal" && o.payment_status !== "lunas",
  );

  const fail = (retry: () => void) =>
    toast({
      tone: "error",
      message: FAILED,
      action: { label: "Coba lagi", run: retry },
    });

  const undoStatuses = (previous: { id: string; status: OrderStatus }[]) => ({
    label: "Urungkan",
    run: () =>
      start(async () => {
        const undo = await restoreStatuses(previous).catch(() => null);
        toast(
          undo?.ok
            ? { tone: "done", message: "Dikembalikan seperti semula." }
            : { tone: "error", message: FAILED },
        );
      }),
  });

  const advance = () =>
    start(async () => {
      const result = await advanceOrders(ids).catch(() => null);
      if (!result?.ok) return fail(advance);
      clear();
      toast({
        tone: "done",
        message: `${result.previous.length} pesanan dimajukan.`,
        action: undoStatuses(result.previous),
      });
    });

  const changeStatus = (status: OrderStatus) =>
    start(async () => {
      const result = await setOrdersStatus(ids, status).catch(() => null);
      if (!result?.ok) return fail(() => changeStatus(status));
      clear();
      toast(
        result.previous.length === 0
          ? {
              tone: "done",
              message: `Semua pesanan terpilih sudah ${ORDER_STATUS_LABEL[status]}.`,
            }
          : {
              tone: "done",
              message: `${result.previous.length} pesanan dipindah ke ${ORDER_STATUS_LABEL[status]}.`,
              action: undoStatuses(result.previous),
            },
      );
    });

  const markPaid = () =>
    start(async () => {
      const result = await markOrdersPaid(ids).catch(() => null);
      if (!result?.ok) return fail(markPaid);
      clear();
      const previous = result.previous;
      toast({
        tone: "done",
        message: `${previous.length} pesanan dicatat lunas.`,
        action:
          previous.length > 0
            ? {
                label: "Urungkan",
                run: () =>
                  start(async () => {
                    const undo = await restorePayments(previous).catch(
                      () => null,
                    );
                    toast(
                      undo?.ok
                        ? {
                            tone: "done",
                            message: "Dikembalikan seperti semula.",
                          }
                        : { tone: "error", message: FAILED },
                    );
                  }),
              }
            : undefined,
      });
    });

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div
        role="region"
        aria-label="Tabel pesanan, geser untuk melihat kolom lain"
        tabIndex={0}
        className={`${card} overflow-x-auto focus-visible:[outline-offset:-2px]`}
      >
        <table className="w-full min-w-[56rem] border-collapse text-sm">
          <caption className="sr-only">Daftar pesanan</caption>
          <thead>
            <tr className="border-line border-b">
              <th scope="col" className="w-12 py-2.5 pl-4">
                <input
                  ref={all}
                  type="checkbox"
                  aria-label="Pilih semua pesanan"
                  checked={allChecked}
                  onChange={() =>
                    setSelected(
                      allChecked ? new Set() : new Set(orders.map((o) => o.id)),
                    )
                  }
                  className="hit-44 size-5 cursor-pointer"
                />
              </th>
              <th scope="col" className={th}>
                Pemesan
              </th>
              <th scope="col" className={th}>
                Pesanan
              </th>
              <th scope="col" className={th}>
                Terima
              </th>
              <th scope="col" className={`${th} text-right`}>
                Total
              </th>
              <th scope="col" className={th}>
                Bayar
              </th>
              <th scope="col" className={th}>
                Status
              </th>
              <th scope="col" className="w-24 pr-4">
                <span className="sr-only">Aksi</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-line divide-y">
            {orders.map((order) => {
              const { total } = totalOf(order);
              const isSelected = selected.has(order.id);
              const cancelled = order.status === "batal";
              const delivery = order.fulfillment === "delivery";
              return (
                <tr
                  key={order.id}
                  className={`${isSelected ? "bg-field" : "hover:bg-gray-50"} ${cancelled ? "text-ink-soft" : ""}`}
                >
                  <td className="py-3 pl-4 align-middle">
                    <input
                      type="checkbox"
                      aria-label={`Pilih pesanan ${order.code} dari ${order.customer_name}`}
                      checked={isSelected}
                      onChange={() => toggle(order.id)}
                      className="hit-44 size-5 cursor-pointer"
                    />
                  </td>
                  <td className={td}>
                    <span className="block font-semibold">
                      {order.customer_name}
                    </span>
                    <span className="text-ink-soft block text-xs tabular-nums">
                      #{order.code}
                    </span>
                  </td>
                  <td className={`${td} max-w-64`}>
                    <span className="line-clamp-2">
                      {order.items
                        .map(
                          (i) =>
                            `${lineName(i.product_name, i.addons)} ×${i.qty}`,
                        )
                        .join(", ")}
                    </span>
                  </td>
                  <td className={`${td} whitespace-nowrap`}>
                    <span className="inline-flex items-center gap-1.5">
                      {delivery ? (
                        <Bike
                          aria-hidden
                          className="size-4"
                          strokeWidth={1.75}
                        />
                      ) : (
                        <Store
                          aria-hidden
                          className="size-4"
                          strokeWidth={1.75}
                        />
                      )}
                      {delivery ? "Diantar" : "Ambil"}
                    </span>
                    {order.time_note && (
                      <span className="text-ink-soft block text-xs">
                        {order.time_note}
                      </span>
                    )}
                  </td>
                  <td
                    className={`${td} text-right font-semibold whitespace-nowrap tabular-nums`}
                  >
                    {formatRupiah(total)}
                  </td>
                  <td className={td}>
                    {cancelled ? (
                      <span aria-hidden>–</span>
                    ) : (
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
                  </td>
                  <td className={td}>
                    <Pill tone={STATUS_TONE[order.status]}>
                      {ORDER_STATUS_LABEL[order.status]}
                    </Pill>
                  </td>
                  <td className="py-3 pr-4 align-middle">
                    <span className="flex justify-end gap-1">
                      <a
                        href={chatHref(order)}
                        target="_blank"
                        rel="noopener"
                        aria-label={`Chat ${order.customer_name} di WhatsApp (tab baru)`}
                        title="Chat WhatsApp"
                        className="text-ink-soft hover:bg-active hover:text-ink hit-44 grid size-9 place-items-center rounded-full"
                      >
                        <MessageCircle aria-hidden className="size-4" />
                      </a>
                      <Link
                        href={`/dashboard/pesanan/${order.id}`}
                        aria-label={`Ubah pesanan ${order.code} dari ${order.customer_name}`}
                        title="Ubah"
                        className="text-ink-soft hover:bg-active hover:text-ink hit-44 grid size-9 place-items-center rounded-full"
                      >
                        <Pencil aria-hidden className="size-4" />
                      </Link>
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {chosen.length > 0 && (
        <div
          role="region"
          aria-label="Aksi untuk pesanan terpilih"
          data-bulk-bar
          aria-busy={pending}
          className="bg-ink text-ground shadow-float sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 flex flex-wrap items-center gap-2 rounded-2xl p-2 pl-4 lg:bottom-4"
        >
          <p
            className="mr-auto text-sm font-semibold tabular-nums"
            role="status"
          >
            {pending ? "Menyimpan…" : `${chosen.length} dipilih`}
          </p>
          <button
            type="button"
            disabled={pending || canAdvance.length === 0}
            onClick={advance}
            className="bg-brand text-brand-ink hover:bg-brand/85 inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold disabled:opacity-50"
          >
            <ListChecks aria-hidden className="size-4" />
            Majukan status
            {canAdvance.length !== chosen.length && ` (${canAdvance.length})`}
          </button>
          <button
            type="button"
            disabled={pending || canPay.length === 0}
            onClick={markPaid}
            className="bg-ground text-ink hover:bg-field inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold disabled:opacity-50"
          >
            Tandai lunas
            {canPay.length !== chosen.length && ` (${canPay.length})`}
          </button>
          <select
            aria-label="Ubah status terpilih ke"
            disabled={pending}
            value=""
            onChange={(e) => {
              if (e.target.value) changeStatus(e.target.value as OrderStatus);
            }}
            className="text-ink bg-ground h-10 min-w-44 shrink-0 rounded-full border-0 pl-4 text-sm font-semibold disabled:opacity-50"
          >
            <option value="">Ubah status ke…</option>
            {Object.entries(ORDER_STATUS_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={clear}
            aria-label="Batalkan pilihan"
            className="text-sidebar-soft hover:bg-sidebar-hover grid size-10 place-items-center rounded-full"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
      )}
    </div>
  );
}
