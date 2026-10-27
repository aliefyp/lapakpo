"use client";

import { useState } from "react";
import { CirclePlus } from "lucide-react";
import { QuickSheet, useQuickPanel } from "@/components/owner/quick-panel";
import { textAction } from "@/components/owner/ui";
import type { AddonSnap } from "@/lib/domain/addons";
import { formatRupiah } from "@/lib/domain/format";

/**
 * "Dengan add-on" di form pesanan owner: pilih add-on untuk satu baris baru menu ini. Jumlahnya
 * diatur sesudahnya dengan stepper baris itu.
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
  const { open, toggle, close, root, trigger, id } = useQuickPanel();
  const [chosen, setChosen] = useState<string[]>([]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        ref={trigger}
        aria-expanded={open}
        aria-controls={id}
        onClick={toggle}
        className={`${textAction} -ml-3 h-10 text-[0.8125rem]`}
      >
        <CirclePlus aria-hidden className="size-4" />
        Dengan add-on
      </button>
      {open && (
        <QuickSheet id={id} label={`Add-on ${name}`} onClose={close}>
          <p className="text-sm font-semibold">Add-on {name}</p>
          <p className="text-ink-soft text-[0.8125rem]">
            Menambah satu porsi dengan tambahan ini.
          </p>
          <ul className="divide-line mt-2 divide-y">
            {addons.map((a) => (
              <li key={a.id}>
                <label className="flex min-h-11 items-center gap-3">
                  <input
                    type="checkbox"
                    checked={chosen.includes(a.id)}
                    onChange={() =>
                      setChosen(
                        chosen.includes(a.id)
                          ? chosen.filter((x) => x !== a.id)
                          : [...chosen, a.id],
                      )
                    }
                    className="size-5 shrink-0 accent-[var(--accent)]"
                  />
                  <span className="flex-1 text-sm">{a.name}</span>
                  <span className="text-ink-soft text-sm tabular-nums">
                    {a.price > 0 ? `+${formatRupiah(a.price)}` : "Gratis"}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <button
            type="button"
            disabled={chosen.length === 0}
            onClick={() => {
              onPick(chosen);
              setChosen([]);
              close();
            }}
            className="bg-accent text-accent-ink mt-3 flex h-11 w-full items-center justify-center rounded-full text-sm font-semibold disabled:opacity-50"
          >
            Tambah 1 porsi
          </button>
        </QuickSheet>
      )}
    </div>
  );
}
