"use client";

import Link from "next/link";
import { startTransition, useActionState } from "react";
import type { CategoryState } from "@/app/dashboard/menu/actions";
import { Field, inputClass, sectionTitle } from "./fields";
import { EmptyState, Saving, secondaryButton } from "./ui";
import { Plus, UtensilsCrossed } from "lucide-react";
import { useResultToast } from "./use-result-toast";

type Props = {
  action: (prev: CategoryState, form: FormData) => Promise<CategoryState>;
  /** Semua menu toko; `category` = nama kategori menu itu sekarang (bila di kategori lain). */
  products: {
    id: string;
    name: string;
    is_active: boolean;
    category: string | null;
  }[];
  initial: { name: string; description: string; product_ids: string[] };
  submitLabel: string;
};

/** Kategori menu: nama, deskripsi untuk pemesan, dan menu yang dikelompokkan di dalamnya. */
export function CategoryForm({
  action,
  products,
  initial,
  submitLabel,
}: Props) {
  const [state, formAction, pending] = useActionState(
    action,
    {} as CategoryState,
  );
  useResultToast(state);
  const err = state.fields ?? {};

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
        label="Nama kategori"
        required
        htmlFor="name"
        error={err.name}
        hint="Mis. Dimsum Ori, Minuman, Paket."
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
        label="Deskripsi (opsional)"
        htmlFor="description"
        hint="Tampil di bawah judul kategori di halaman pemesan."
      >
        <textarea
          id="description"
          name="description"
          rows={2}
          maxLength={300}
          defaultValue={initial.description}
          className={`${inputClass} h-auto py-3`}
        />
      </Field>

      <fieldset>
        <legend className={sectionTitle}>Menu di kategori ini</legend>
        <p className="text-ink-soft mt-1 text-sm">
          Satu menu hanya bisa di satu kategori. Menu dari kategori lain akan
          pindah ke sini.
        </p>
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
              Buat menu dulu, lalu kelompokkan ke kategori ini.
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
                  <span
                    className={`flex-1 ${p.is_active ? "" : "text-ink-soft"}`}
                  >
                    {p.name}
                    {!p.is_active && " · nonaktif"}
                  </span>
                  {p.category && !initial.product_ids.includes(p.id) && (
                    <span className="text-ink-soft text-[0.8125rem]">
                      di {p.category}
                    </span>
                  )}
                </label>
              </li>
            ))}
          </ul>
        )}
      </fieldset>

      <div className="border-line bg-frame sticky bottom-0 -mx-4 flex gap-2 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:-mx-8 lg:px-8">
        <Link
          href="/dashboard/menu?tab=kategori"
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
