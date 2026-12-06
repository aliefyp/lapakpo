"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import type { AddonState } from "@/app/dashboard/menu/actions";
import { Field, MoneyInput, inputClass, sectionTitle } from "./fields";
import { HppField } from "./hpp-field";
import { EmptyState, Saving, secondaryButton } from "./ui";
import { Plus, UtensilsCrossed } from "lucide-react";
import { useResultToast } from "./use-result-toast";

type Props = {
  action: (prev: AddonState, form: FormData) => Promise<AddonState>;
  products: { id: string; name: string; is_active: boolean }[];
  initial: {
    name: string;
    price: number | null;
    /** Modal per porsi; null = belum diisi. */
    hpp: number | null;
    is_active: boolean;
    product_ids: string[];
  };
  submitLabel: string;
};

/** Add-on toko: nama, harga tambahan dan modal per porsi, dan menu yang bisa memakainya. */
export function AddonForm({ action, products, initial, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState(action, {} as AddonState);
  useResultToast(state);
  const [price, setPrice] = useState(
    initial.price === null ? "" : String(initial.price),
  );
  const [hpp, setHpp] = useState(
    initial.hpp === null ? "" : String(initial.hpp),
  );
  const err = state.fields ?? {};
  const priceDigits = price.replace(/\D/g, "");

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        startTransition(() => formAction(form));
      }}
      noValidate
      className="space-y-5"
    >
      {state.error && (
        <p
          role="alert"
          className="bg-pill-negative text-pill-negative-ink rounded-xl p-3 text-sm font-medium"
        >
          {state.error}
        </p>
      )}
      <Field
        label="Nama add-on"
        required
        htmlFor="name"
        error={err.name}
        hint="Mis. Mentai, Ekstra keju, Saus sambal."
      >
        <input
          id="name"
          name="name"
          defaultValue={initial.name}
          maxLength={60}
          className={inputClass}
        />
      </Field>
      <Field
        label="Harga tambahan"
        required
        htmlFor="price"
        error={err.price}
        hint="Ditambahkan ke harga menu untuk setiap porsi. Tulis 0 kalau gratis."
      >
        <MoneyInput id="price" value={price} onChange={setPrice} />
      </Field>
      <HppField
        id="hpp"
        value={hpp}
        onChange={setHpp}
        price={priceDigits ? Number(priceDigits) : null}
      />

      <fieldset>
        <legend className={sectionTitle}>Bisa dipilih di menu</legend>
        {products.length === 0 ? (
          <div className="mt-3">
            <EmptyState
              compact
              level={3}
              icon={UtensilsCrossed}
              title="Belum ada menu"
              action={
                <Link href="/dashboard/menu/baru" className={secondaryButton}>
                  <Plus aria-hidden className="size-4" />
                  Tambah menu
                </Link>
              }
            >
              Buat menu dulu, lalu pasang add-on ini ke menu tersebut.
            </EmptyState>
          </div>
        ) : (
          <ul className="divide-line border-line mt-2 divide-y border-b">
            {products.map((p) => (
              <li key={p.id}>
                <label className="flex min-h-12 items-center gap-3 py-1">
                  <input
                    type="checkbox"
                    name="product_ids"
                    value={p.id}
                    defaultChecked={initial.product_ids.includes(p.id)}
                    className="size-5 shrink-0 accent-[var(--accent)]"
                  />
                  <span className={p.is_active ? "" : "text-ink-soft"}>
                    {p.name}
                    {!p.is_active && " · nonaktif"}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </fieldset>

      <label className="flex min-h-11 items-center gap-3 font-semibold">
        <input
          type="checkbox"
          name="is_active"
          defaultChecked={initial.is_active}
          className="size-5 accent-[var(--accent)]"
        />
        Aktif, bisa dipilih pemesan
      </label>

      <div className="border-line bg-frame sticky bottom-0 -mx-4 flex gap-2 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:-mx-8 lg:px-8">
        <Link
          href="/dashboard/menu?tab=addon"
          className="border-control bg-ground hover:bg-field inline-flex h-12 items-center justify-center rounded-full border px-5 font-semibold transition-colors"
        >
          Batal
        </Link>
        <button
          type="submit"
          disabled={pending}
          className="bg-accent text-accent-ink hover:bg-accent/90 flex h-12 flex-1 items-center justify-center rounded-full font-semibold transition-colors disabled:opacity-70"
        >
          {pending ? <Saving /> : submitLabel}
        </button>
      </div>
    </form>
  );
}
