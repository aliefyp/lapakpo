"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import type { ProductState } from "@/app/dashboard/menu/actions";
import { Field, MoneyInput, inputClass } from "./fields";
import { PhotoInput } from "./photo-input";

type Props = {
  action: (prev: ProductState, form: FormData) => Promise<ProductState>;
  storeId: string;
  publicBase: string;
  initial: {
    name: string;
    description: string;
    base_price: number;
    photo_path: string | null;
    is_active: boolean;
  };
  submitLabel: string;
};

export function ProductForm({
  action,
  storeId,
  publicBase,
  initial,
  submitLabel,
}: Props) {
  const [state, formAction, pending] = useActionState(
    action,
    {} as ProductState,
  );
  const [price, setPrice] = useState(
    initial.base_price ? String(initial.base_price) : "",
  );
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
          className="border-danger text-danger rounded-md border-2 p-3 font-semibold"
        >
          {state.error}
        </p>
      )}
      <Field label="Nama menu" htmlFor="name" error={err.name}>
        <input
          id="name"
          name="name"
          defaultValue={initial.name}
          maxLength={80}
          className={inputClass}
        />
      </Field>
      <Field
        label="Keterangan (opsional)"
        htmlFor="description"
        hint="Mis. isi, ukuran, atau berat."
      >
        <input
          id="description"
          name="description"
          defaultValue={initial.description}
          className={inputClass}
        />
      </Field>
      <Field
        label="Harga dasar"
        htmlFor="base_price"
        error={err.price}
        hint="Harga ini dipakai sebagai harga awal saat menu dimasukkan ke PO."
      >
        <MoneyInput id="base_price" value={price} onChange={setPrice} />
      </Field>
      <PhotoInput
        name="photo_path"
        storeId={storeId}
        initialPath={initial.photo_path}
        publicBase={publicBase}
        label="Foto (opsional)"
        prefix="menu"
      />
      <label className="flex min-h-11 items-center gap-3 font-semibold">
        <input
          type="checkbox"
          name="is_active"
          defaultChecked={initial.is_active}
          className="size-5 accent-[var(--accent)]"
        />
        Aktif di katalog
      </label>
      <div className="border-line bg-ground sticky bottom-0 -mx-4 flex gap-2 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Link
          href="/dashboard/menu"
          className="border-line inline-flex h-12 items-center justify-center rounded-md border-2 px-5 font-bold"
        >
          Batal
        </Link>
        <button
          type="submit"
          disabled={pending}
          className="bg-accent text-accent-ink flex h-12 flex-1 items-center justify-center rounded-md text-lg font-bold disabled:opacity-70"
        >
          {pending ? "Menyimpan…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
