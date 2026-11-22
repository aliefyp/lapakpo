"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, CirclePlus } from "lucide-react";
import { textAction } from "@/components/owner/ui";
import type { AddonSnap } from "@/lib/domain/addons";
import { formatRupiah } from "@/lib/domain/format";

/**
 * "Dengan add-on" di form pesanan owner: pilih add-on untuk satu baris baru menu ini. Jumlahnya
 * diatur sesudahnya dengan stepper baris itu. Panelnya membuka di dalam baris (bukan popover),
 * karena daftar menu bisa di-scroll dan popover di dalamnya terpotong.
 */
export function AddonPicker({
  name,
  addons,
  onPick,
}: {
  name: string;
  addons: AddonSnap[];
  onPick: (addonIds: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<string[]>([]);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (!open) {
      // Kembalikan fokus ke tombol pembuka setelah panel ditutup (tombolnya baru muncul lagi).
      if (wasOpen.current) trigger.current?.focus();
      wasOpen.current = false;
      return;
    }
    wasOpen.current = true;
    const el = panel.current;
    el?.querySelector<HTMLElement>("input")?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [open]);

  const close = () => {
    setOpen(false);
    setChosen([]);
  };
  const extra = addons
    .filter((a) => chosen.includes(a.id))
    .reduce((sum, a) => sum + a.price, 0);

  return (
    <div>
      {!open && (
        <button
          type="button"
          ref={trigger}
          aria-expanded={false}
          aria-controls={id}
          onClick={() => setOpen(true)}
          className={`${textAction} -ml-3 h-10 text-[0.8125rem]`}
        >
          <CirclePlus aria-hidden className="size-4" />
          Dengan add-on
        </button>
      )}
      {open && (
        <div
          ref={panel}
          id={id}
          role="group"
          aria-label={`Add-on ${name}`}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              close();
            }
          }}
          className="bg-field mt-2 rounded-2xl p-3"
        >
          <p className="text-ink-soft px-1 text-[0.8125rem]">
            Pilih add-on untuk 1 porsi {name}
          </p>
          <ul className="mt-1.5 space-y-1">
            {addons.map((a) => {
              const on = chosen.includes(a.id);
              return (
                <li key={a.id}>
                  <label
                    className={`has-[:focus-visible]:ring-ink/30 flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 transition-colors has-[:focus-visible]:ring-2 ${
                      on
                        ? "bg-ground shadow-[0_1px_2px_rgb(31_32_48/0.08)]"
                        : "hover:bg-ground/60"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() =>
                        setChosen(
                          on
                            ? chosen.filter((x) => x !== a.id)
                            : [...chosen, a.id],
                        )
                      }
                      className="sr-only"
                    />
                    <span
                      aria-hidden
                      className={`flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        on
                          ? "border-ink bg-ink text-ground"
                          : "border-control bg-ground"
                      }`}
                    >
                      {on && <Check className="size-3.5" strokeWidth={3} />}
                    </span>
                    <span className="min-w-0 flex-1 text-sm">{a.name}</span>
                    <span className="text-ink-soft text-sm tabular-nums">
                      {a.price > 0 ? `+${formatRupiah(a.price)}` : "Gratis"}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 flex items-center justify-end gap-1">
            <button type="button" onClick={close} className={textAction}>
              Batal
            </button>
            <button
              type="button"
              disabled={chosen.length === 0}
              onClick={() => {
                onPick(chosen);
                close();
              }}
              className="bg-accent text-accent-ink hover:bg-accent/90 disabled:bg-ink/10 disabled:text-ink-soft h-11 rounded-full px-5 text-sm font-semibold transition-colors disabled:cursor-not-allowed"
            >
              {chosen.length === 0
                ? "Pilih add-on dulu"
                : `Tambah 1 porsi${extra > 0 ? ` · +${formatRupiah(extra)}` : ""}`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
