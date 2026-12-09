"use client";

import { useEffect, useRef, useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import { formatRupiah } from "@/lib/domain/format";
import { maxSelectable } from "@/lib/domain/quota";
import { variantHint, type VariantInfo } from "@/lib/domain/variants";

type SheetVariant = {
  id: string;
  price: number;
  remaining: number | null;
  variant: VariantInfo | null;
};

/**
 * Lembar "pilih ukuran/rasa/warna" untuk menu bervarian. Setiap varian punya harga, sisa, dan
 * stepper sendiri, jadi pemesan bisa mengambil beberapa varian sekaligus. Memakai <dialog> bawaan
 * seperti lembar add-on dan kelas t-* supaya ikut gaya tema toko.
 */
export function VariantSheet({
  name,
  label,
  variants,
  inCart,
  onAdd,
  onClose,
}: {
  name: string;
  label: string;
  variants: SheetVariant[];
  /** Jumlah tiap varian yang sudah ada di keranjang; mengurangi sisa yang boleh ditambah. */
  inCart: (itemId: string) => number;
  onAdd: (lines: { itemId: string; qty: number }[]) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [qtys, setQtys] = useState<Record<string, number>>({});

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
  }, []);

  const lines = variants
    .map((v) => ({ itemId: v.id, qty: qtys[v.id] ?? 0, price: v.price }))
    .filter((l) => l.qty > 0);
  const count = lines.reduce((sum, l) => sum + l.qty, 0);
  const total = lines.reduce((sum, l) => sum + l.qty * l.price, 0);

  return (
    <dialog
      ref={dialog}
      aria-label={`Pilih ${label.toLowerCase()} ${name}`}
      onClose={onClose}
      onClick={(e) => {
        // Ketukan di tirai (di luar lembar) menutup.
        if (e.target === e.currentTarget) dialog.current?.close();
      }}
      className="t-sheet text-ink m-0 mt-auto w-full max-w-none p-0 backdrop:bg-black/45 sm:m-auto sm:max-w-md"
    >
      <div className="px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="t-title text-xl">{name}</h2>
            <p className="text-ink-soft mt-0.5 text-sm">
              Pilih {label.toLowerCase()} dan jumlahnya.
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup"
            onClick={() => dialog.current?.close()}
            className="text-ink-soft hover:text-ink -mt-1 -mr-2 grid size-11 shrink-0 place-items-center"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>

        <ul className="mt-4 space-y-2">
          {variants.map((v) => {
            const max = Math.max(maxSelectable(v.remaining) - inCart(v.id), 0);
            const soldOut = v.remaining === 0;
            const qty = qtys[v.id] ?? 0;
            const vname = v.variant?.name ?? "";
            const hint = variantHint({
              remaining: v.remaining,
              inCart: inCart(v.id),
              qty,
            });
            const set = (next: number) =>
              setQtys({ ...qtys, [v.id]: Math.min(Math.max(next, 0), max) });
            return (
              <li
                key={v.id}
                className="t-choice flex min-h-14 items-center gap-3 py-2 ps-5 pe-3"
              >
                <div className="min-w-0 flex-1">
                  <p className={`font-semibold ${soldOut ? "opacity-60" : ""}`}>
                    {vname}
                  </p>
                  <p className="text-sm tabular-nums">
                    <span className={soldOut ? "opacity-60" : ""}>
                      {formatRupiah(v.price)}
                    </span>
                    {v.remaining !== null && (
                      <span
                        className={
                          soldOut
                            ? "text-danger ml-3 font-semibold"
                            : "text-ink-soft ml-3"
                        }
                      >
                        {soldOut ? "Habis" : `Sisa ${v.remaining}`}
                      </span>
                    )}
                  </p>
                  {hint && (
                    <p
                      aria-live="polite"
                      className={`mt-0.5 text-sm ${hint.limit ? "font-semibold" : "text-ink-soft"}`}
                    >
                      {hint.text}
                    </p>
                  )}
                </div>
                <div className="t-btn-line t-stepper flex items-center">
                  <button
                    type="button"
                    aria-label={`Kurangi ${vname}`}
                    disabled={qty <= 0}
                    onClick={() => set(qty - 1)}
                    className="grid size-10 place-items-center disabled:opacity-35"
                  >
                    <Minus aria-hidden className="size-4" />
                  </button>
                  <output
                    aria-live="polite"
                    aria-label={`Jumlah ${vname}`}
                    className="min-w-6 text-center font-bold tabular-nums"
                  >
                    {qty}
                  </output>
                  <button
                    type="button"
                    aria-label={`Tambah ${vname}`}
                    disabled={soldOut || qty >= max}
                    onClick={() => set(qty + 1)}
                    className="grid size-10 place-items-center disabled:opacity-35"
                  >
                    <Plus aria-hidden className="size-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        <button
          type="button"
          disabled={count === 0}
          onClick={() => {
            onAdd(lines.map(({ itemId, qty }) => ({ itemId, qty })));
            dialog.current?.close();
          }}
          className="t-btn mt-5 flex h-12 w-full items-center justify-center gap-3 px-3 tabular-nums"
        >
          {count === 0 ? (
            `Pilih ${label.toLowerCase()} dulu`
          ) : (
            <>
              <span>Tambah ke keranjang</span>
              <span>{formatRupiah(total)}</span>
            </>
          )}
        </button>
      </div>
    </dialog>
  );
}
