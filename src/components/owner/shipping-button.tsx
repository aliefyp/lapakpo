"use client";

import { useState, useTransition } from "react";
import { ChevronDown, Pencil, TriangleAlert } from "lucide-react";
import { setShippingFee } from "@/app/dashboard/actions";
import { QuickSheet, useQuickPanel } from "@/components/owner/quick-panel";
import { useToast } from "@/components/owner/toast";
import { textAction } from "@/components/owner/ui";
import { formatRupiah } from "@/lib/domain/format";

const FAILED = "Ongkir belum tersimpan. Periksa sinyal, lalu coba lagi.";

/**
 * Isi ongkir pesanan antar tanpa masuk ke form ubah. `missing`: tanda peringatan di kartu yang
 * bisa diketuk; selain itu tombol teks "Ubah ongkir" di detail kartu. Bisa diurungkan dari pesan.
 */
export function ShippingButton({
  orderId,
  name,
  fee,
  missing,
}: {
  orderId: string;
  name: string;
  /** NULL = belum diisi; 0 = gratis. */
  fee: number | null;
  missing: boolean;
}) {
  const { open, toggle, close, root, trigger, id } = useQuickPanel();
  const [pending, start] = useTransition();
  const [value, setValue] = useState(fee === null ? "" : String(fee));
  const toast = useToast();
  // Kosong = belum diisi (tidak bisa disimpan); "0" sah dan berarti gratis ongkir.
  const digits = value.replace(/\D/g, "");
  const amount = digits ? Number(digits) : null;
  const canSave = amount !== null && amount !== fee;

  const save = (next: number | null, undo: boolean) =>
    start(async () => {
      const result = await setShippingFee(orderId, next).catch(() => null);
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
          next === null
            ? `Ongkir ${name} dikosongkan lagi.`
            : next === 0
              ? `Ongkir ${name} dicatat gratis.`
              : `Ongkir ${name} dicatat ${formatRupiah(next)}.`,
        action:
          undo && previous !== undefined
            ? { label: "Urungkan", run: () => save(previous, false) }
            : undefined,
      });
    });

  const label = missing ? `Isi ongkir ${name}` : `Ubah ongkir ${name}`;
  return (
    <div ref={root} className="relative">
      {missing ? (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          aria-label={`Ongkir belum diisi. ${label}`}
          title="Ongkir belum diisi"
          ref={trigger}
          onClick={toggle}
          className="hit-44 bg-pill-warning text-pill-warning-ink inline-flex h-8 shrink-0 items-center gap-1 rounded-full pr-2 pl-2.5 text-xs font-semibold whitespace-nowrap transition-[filter] hover:brightness-95"
        >
          <TriangleAlert aria-hidden className="size-3.5" />
          {/* Di kartu sempit cukup ikonnya; teksnya tetap dibaca pembaca layar. */}
          <span className="hidden @lg:inline">Ongkir</span>
          {/* Chevron seperti label bayar: tanda bahwa chip ini membuka panel. */}
          <ChevronDown
            aria-hidden
            className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>
      ) : (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          aria-label={label}
          ref={trigger}
          onClick={toggle}
          className={`${textAction} -my-2`}
        >
          <Pencil aria-hidden className="size-3.5" />
          Ubah ongkir
        </button>
      )}

      {open && (
        <QuickSheet id={id} label={label} onClose={close}>
          <p className="text-sm font-semibold">
            {missing ? "Isi ongkir" : "Ubah ongkir"}
          </p>
          <p className="text-ink-soft text-[0.8125rem]">
            Untuk {name}. Ikut masuk ke total dan invoice.
          </p>
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (canSave) save(amount, true);
            }}
          >
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">Ongkir</span>
              <span
                aria-hidden
                className="text-ink-soft pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm"
              >
                Rp
              </span>
              <input
                inputMode="numeric"
                autoFocus
                placeholder="0 = gratis"
                value={amount === null ? "" : amount.toLocaleString("id-ID")}
                onChange={(e) => setValue(e.target.value)}
                className="border-control bg-ground focus:border-ink focus:ring-ink/10 h-11 w-full rounded-full border pr-3 pl-9 text-base tabular-nums focus:ring-3 focus:outline-none focus-visible:outline-none sm:text-sm"
              />
            </label>
            <button
              type="submit"
              disabled={pending || !canSave}
              className="bg-accent text-accent-ink hover:bg-accent/90 h-11 shrink-0 rounded-full px-5 text-sm font-semibold disabled:opacity-50"
            >
              Simpan
            </button>
          </form>
        </QuickSheet>
      )}
    </div>
  );
}
