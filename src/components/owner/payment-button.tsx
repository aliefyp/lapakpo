"use client";

import { useState, useTransition } from "react";
import { Check, ChevronDown } from "lucide-react";
import { setPayment, type Payment } from "@/app/dashboard/actions";
import { QuickSheet, useQuickPanel } from "@/components/owner/quick-panel";
import { useToast } from "@/components/owner/toast";
import { formatRupiah } from "@/lib/domain/format";
import {
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
} from "@/lib/domain/status";

const TONE = {
  belum_bayar: "bg-pill-negative text-pill-negative-ink",
  dp: "bg-pill-warning text-pill-warning-ink",
  lunas: "bg-pill-positive text-pill-positive-ink",
} as const;

const FAILED = "Pembayaran belum tersimpan. Periksa sinyal, lalu coba lagi.";
type Method = NonNullable<Payment["payment_method"]>;

/**
 * Label bayar di kartu pesanan yang bisa diketuk: panel kecil untuk mencatat lunas (sekali tap),
 * DP dengan jumlahnya, dan metode bayar, tanpa masuk ke form ubah. Bisa diurungkan dari pesan.
 */
export function PaymentButton({
  orderId,
  name,
  total,
  payment,
}: {
  orderId: string;
  name: string;
  total: number;
  payment: Payment;
}) {
  const { open, toggle, close, root, trigger, id: panelId } = useQuickPanel();
  const [pending, start] = useTransition();
  const [method, setMethod] = useState<Method | null>(payment.payment_method);
  const [dp, setDp] = useState(
    payment.payment_status === "dp" ? String(payment.paid_amount) : "",
  );
  const toast = useToast();
  const due = Math.max(total - payment.paid_amount, 0);

  const save = (next: Payment, undo: boolean) =>
    start(async () => {
      const result = await setPayment(orderId, next).catch(() => null);
      if (!result?.ok) {
        toast({
          tone: "error",
          message: FAILED,
          action: { label: "Coba lagi", run: () => save(next, undo) },
        });
        return;
      }
      close();
      const previous = result.previous;
      toast({
        tone: "done",
        message:
          next.payment_status === "dp"
            ? `${name} dicatat DP ${formatRupiah(next.paid_amount)}.`
            : `${name} dicatat ${PAYMENT_STATUS_LABEL[next.payment_status]}.`,
        action:
          undo && previous
            ? { label: "Urungkan", run: () => save(previous, false) }
            : undefined,
      });
    });

  const dpAmount = Number(dp.replace(/\D/g, "")) || 0;
  const label =
    payment.payment_status === "dp" && due > 0
      ? `DP · sisa ${formatRupiah(due)}`
      : PAYMENT_STATUS_LABEL[payment.payment_status];

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${label}. Catat pembayaran ${name}`}
        ref={trigger}
        onClick={toggle}
        className={`hit-44 inline-flex h-8 items-center gap-1 rounded-full pr-2 pl-2.5 text-xs font-semibold whitespace-nowrap transition-[filter] hover:brightness-95 ${TONE[payment.payment_status]}`}
      >
        {label}
        <ChevronDown
          aria-hidden
          className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <QuickSheet
          id={panelId}
          label={`Catat pembayaran ${name}`}
          onClose={close}
        >
          <p className="text-sm font-semibold">Catat pembayaran</p>
          <p className="text-ink-soft text-[0.8125rem] tabular-nums">
            {name} · Total {formatRupiah(total)}
          </p>

          {payment.payment_status !== "lunas" && (
            <button
              type="button"
              disabled={pending}
              autoFocus
              onClick={() =>
                save(
                  {
                    payment_status: "lunas",
                    paid_amount: 0,
                    payment_method: method,
                  },
                  true,
                )
              }
              className="bg-brand text-brand-ink hover:bg-brand/85 mt-3 flex h-11 w-full items-center justify-center gap-1.5 rounded-full text-sm font-semibold tabular-nums disabled:opacity-60"
            >
              <Check aria-hidden className="size-4" />
              Lunas · {formatRupiah(total)}
            </button>
          )}

          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (dpAmount <= 0) return;
              save(
                {
                  payment_status: dpAmount >= total ? "lunas" : "dp",
                  paid_amount: dpAmount >= total ? 0 : dpAmount,
                  payment_method: method,
                },
                true,
              );
            }}
          >
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">Jumlah DP</span>
              <span
                aria-hidden
                className="text-ink-soft pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm"
              >
                Rp
              </span>
              <input
                inputMode="numeric"
                placeholder="Jumlah DP"
                value={dpAmount ? dpAmount.toLocaleString("id-ID") : ""}
                onChange={(e) => setDp(e.target.value)}
                className="border-control bg-ground focus:border-ink focus:ring-ink/10 h-11 w-full rounded-full border pr-3 pl-9 text-base tabular-nums focus:ring-3 focus:outline-none focus-visible:outline-none sm:text-sm"
              />
            </label>
            <button
              type="submit"
              disabled={pending || dpAmount <= 0}
              className="border-control hover:bg-field h-11 shrink-0 rounded-full border px-4 text-sm font-semibold disabled:opacity-50"
            >
              Simpan DP
            </button>
          </form>

          <fieldset className="mt-3">
            <legend className="text-ink-soft mb-1.5 text-[0.8125rem]">
              Dibayar lewat
            </legend>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(PAYMENT_METHOD_LABEL) as Method[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={method === m}
                  onClick={() => setMethod(method === m ? null : m)}
                  className={`h-11 rounded-full px-3.5 text-[0.8125rem] font-medium transition-colors ${
                    method === m
                      ? "bg-sidebar text-sidebar-ink"
                      : "bg-field text-ink hover:bg-active"
                  }`}
                >
                  {PAYMENT_METHOD_LABEL[m]}
                </button>
              ))}
            </div>
          </fieldset>

          {payment.payment_status === "lunas" &&
            method !== payment.payment_method && (
              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  save({ ...payment, payment_method: method }, true)
                }
                className="bg-accent text-accent-ink mt-3 flex h-10 w-full items-center justify-center rounded-full text-sm font-semibold disabled:opacity-60"
              >
                Simpan metode
              </button>
            )}

          {payment.payment_status !== "belum_bayar" && (
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                save(
                  {
                    payment_status: "belum_bayar",
                    paid_amount: 0,
                    payment_method: null,
                  },
                  true,
                )
              }
              className="text-ink-soft hover:text-ink mt-2 -ml-1 inline-flex h-11 items-center px-1 text-[0.8125rem] font-medium underline underline-offset-2"
            >
              Kembalikan ke Belum bayar
            </button>
          )}
        </QuickSheet>
      )}
    </div>
  );
}
