"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Minus, Plus, X } from "lucide-react";
import { formatRupiah } from "@/lib/domain/format";
import { addonsPrice, type AddonSnap } from "@/lib/domain/addons";

/**
 * Lembar "pilih tambahan" untuk menu yang punya add-on. Memakai <dialog> bawaan (fokus terkurung,
 * Escape menutup) dan kelas t-* sehingga ikut gaya tema toko. Di HP menempel di bawah layar.
 */
export function AddonSheet({
  name,
  price,
  addons,
  max,
  onAdd,
  onClose,
}: {
  name: string;
  price: number;
  addons: AddonSnap[];
  /** Porsi yang masih boleh ditambahkan (kuota dikurangi isi keranjang). */
  max: number;
  onAdd: (addonIds: string[], qty: number) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [chosen, setChosen] = useState<string[]>([]);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
  }, []);

  const picked = addons.filter((a) => chosen.includes(a.id));
  const total = (price + addonsPrice(picked)) * qty;

  return (
    <dialog
      ref={dialog}
      aria-label={`Pilih tambahan ${name}`}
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
            <p className="text-ink-soft mt-0.5 text-sm tabular-nums">
              {formatRupiah(price)} per porsi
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

        <fieldset className="mt-4">
          <legend className="mb-2 font-semibold">
            Tambahan{" "}
            <span className="text-ink-soft font-normal">
              (boleh lebih dari satu)
            </span>
          </legend>
          <div className="space-y-2">
            {addons.map((a) => {
              const on = chosen.includes(a.id);
              return (
                <label
                  key={a.id}
                  className="t-choice flex min-h-12 cursor-pointer items-center gap-3 ps-5 pe-4"
                >
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() =>
                      setChosen(
                        on
                          ? chosen.filter((id) => id !== a.id)
                          : [...chosen, a.id],
                      )
                    }
                    className="sr-only"
                  />
                  <span
                    aria-hidden
                    className="grid size-5 shrink-0 place-items-center rounded-[4px] border-2 border-current"
                  >
                    {on && <Check className="size-3.5" strokeWidth={3} />}
                  </span>
                  <span className="min-w-0 flex-1">{a.name}</span>
                  <span className="tabular-nums">
                    {a.price > 0 ? `+${formatRupiah(a.price)}` : "Gratis"}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-5 flex items-center gap-3">
          <div className="t-btn-line t-stepper flex items-center">
            <button
              type="button"
              aria-label="Kurangi jumlah"
              disabled={qty <= 1}
              onClick={() => setQty(qty - 1)}
              className="grid size-11 place-items-center disabled:opacity-35"
            >
              <Minus aria-hidden className="size-5" />
            </button>
            <output
              aria-live="polite"
              aria-label="Jumlah"
              className="min-w-7 text-center text-lg font-bold tabular-nums"
            >
              {qty}
            </output>
            <button
              type="button"
              aria-label="Tambah jumlah"
              disabled={qty >= max}
              onClick={() => setQty(qty + 1)}
              className="grid size-11 place-items-center disabled:opacity-35"
            >
              <Plus aria-hidden className="size-5" />
            </button>
          </div>
          <button
            type="button"
            disabled={max < 1}
            onClick={() => {
              onAdd(chosen, Math.min(qty, max));
              dialog.current?.close();
            }}
            className="t-btn flex h-12 min-w-0 flex-1 items-center justify-center gap-3 px-3 tabular-nums"
          >
            <span>Tambah</span>
            <span>{formatRupiah(total)}</span>
          </button>
        </div>
        {max < 99 && (
          <p className="text-ink-soft mt-2 text-sm">Sisa {max} porsi.</p>
        )}
      </div>
    </dialog>
  );
}
