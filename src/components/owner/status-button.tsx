"use client";

import { useTransition } from "react";
import { ArrowRight, ListChecks } from "lucide-react";
import {
  advanceOrders,
  restoreStatuses,
  setOrderStatus,
} from "@/app/dashboard/actions";
import { useToast } from "@/components/owner/toast";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/domain/status";

const FAILED = "Status belum tersimpan. Periksa sinyal, lalu coba lagi.";

/** Langkah berikutnya untuk satu pesanan, dengan "Urungkan" di pesan sesudahnya. */
export function AdvanceButton({
  orderId,
  name,
  current,
  next,
}: {
  orderId: string;
  name: string;
  current: OrderStatus;
  next: OrderStatus;
}) {
  const [pending, start] = useTransition();
  const toast = useToast();

  const move = (to: OrderStatus, back: OrderStatus | null) =>
    start(async () => {
      const result = await setOrderStatus(orderId, to).catch(() => null);
      if (!result?.ok) {
        toast({
          tone: "error",
          message: FAILED,
          action: { label: "Coba lagi", run: () => move(to, back) },
        });
        return;
      }
      toast({
        tone: "done",
        message: back
          ? `${name} dipindah ke ${ORDER_STATUS_LABEL[to]}.`
          : `${name} dikembalikan ke ${ORDER_STATUS_LABEL[to]}.`,
        action: back
          ? { label: "Urungkan", run: () => move(back, null) }
          : undefined,
      });
    });

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => move(next, current)}
      aria-label={pending ? undefined : `Tandai ${ORDER_STATUS_LABEL[next]}`}
      className="bg-brand text-brand-ink hover:bg-brand/85 inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-[background-color,transform] active:scale-[0.98] disabled:opacity-60"
    >
      {pending ? (
        "Menyimpan…"
      ) : (
        <>
          {/* Di kartu sempit cukup nama status berikutnya; panah sudah berarti "tandai". */}
          <span>
            <span className="hidden @lg:inline">Tandai </span>
            {ORDER_STATUS_LABEL[next]}
          </span>
          <ArrowRight aria-hidden className="size-4" />
        </>
      )}
    </button>
  );
}

/** Majukan semua pesanan di satu grup status, mis. setelah satu loyang selesai. */
export function BulkAdvanceButton({
  orderIds,
  label,
}: {
  orderIds: string[];
  label: string;
}) {
  const [pending, start] = useTransition();
  const toast = useToast();

  const run = () =>
    start(async () => {
      const result = await advanceOrders(orderIds).catch(() => null);
      if (!result?.ok) {
        toast({
          tone: "error",
          message: FAILED,
          action: { label: "Coba lagi", run },
        });
        return;
      }
      const moved = result.previous;
      toast({
        tone: "done",
        message: `${moved.length} pesanan dimajukan.`,
        action: {
          label: "Urungkan",
          run: () =>
            start(async () => {
              const undo = await restoreStatuses(moved).catch(() => null);
              toast(
                undo?.ok
                  ? { tone: "done", message: "Dikembalikan seperti semula." }
                  : { tone: "error", message: FAILED },
              );
            }),
        },
      });
    });

  return (
    <button
      type="button"
      disabled={pending}
      onClick={run}
      className="hit-44 text-brand-ink bg-ground hover:bg-brand inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[0.8125rem] font-semibold transition-colors disabled:opacity-60"
    >
      <ListChecks aria-hidden className="size-4" />
      {pending ? "Menyimpan…" : label}
    </button>
  );
}
