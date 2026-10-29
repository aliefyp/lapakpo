"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import type { ProductState } from "@/app/dashboard/menu/actions";
import { Field, MoneyInput, inputClass, sectionTitle } from "./fields";
import { Saving } from "./ui";
import { useResultToast } from "./use-result-toast";
import { PhotoInput } from "./photo-input";
import { formatRupiah } from "@/lib/domain/format";

type Props = {
  action: (prev: ProductState, form: FormData) => Promise<ProductState>;
  storeId: string;
  publicBase: string;
  /** Kategori toko untuk mengelompokkan menu di halaman pemesan. */
  categories: { id: string; name: string }[];
  /** Add-on toko yang bisa dipasang ke menu ini. */
  addons: { id: string; name: string; price: number; is_active: boolean }[];
  initial: {
    name: string;
    description: string;
    base_price: number;
    photo_path: string | null;
    is_active: boolean;
    addon_ids: string[];
    category_id: string | null;
  };
  submitLabel: string;
};

export function ProductForm({
  action,
  storeId,
  publicBase,
  categories,
  addons,
  initial,
  submitLabel,
}: Props) {
  const [state, formAction, pending] = useActionState(
    action,
    {} as ProductState,
  );
  useResultToast(state);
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
          className="bg-pill-negative text-pill-negative-ink rounded-xl p-3 text-sm font-medium"
        >
          {state.error}
        </p>
      )}
      <Field label="Nama menu" required htmlFor="name" error={err.name}>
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
        label="Kategori"
        htmlFor="category_id"
        hint={
          categories.length
            ? "Mengelompokkan menu di halaman pemesan, mis. semua ukuran Dimsum Ori."
            : undefined
        }
      >
        {categories.length > 0 ? (
          <>
            <input type="hidden" name="category_present" value="1" />
            <select
              id="category_id"
              name="category_id"
              defaultValue={initial.category_id ?? ""}
              className={inputClass}
            >
              <option value="">Tanpa kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </>
        ) : (
          <p className="text-sm">
            <Link
              href="/dashboard/menu/kategori/baru"
              className="font-semibold underline underline-offset-2"
            >
              Buat kategori
            </Link>{" "}
            <span className="text-ink-soft">
              untuk mengelompokkan menu, mis. &ldquo;Dimsum Ori&rdquo;.
            </span>
          </p>
        )}
      </Field>
      <Field
        label="Harga dasar"
        required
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
      <fieldset>
        <legend className={sectionTitle}>Add-on</legend>
        <p className="text-ink-soft mt-1 text-sm">
          Tambahan yang bisa dipilih pemesan untuk menu ini, mis. mentai atau
          ekstra keju.
        </p>
        {addons.length === 0 ? (
          <p className="mt-2 text-sm">
            <Link
              href="/dashboard/menu/addon/baru"
              className="font-semibold underline underline-offset-2"
            >
              Buat add-on
            </Link>
          </p>
        ) : (
          <>
            <input type="hidden" name="addons_present" value="1" />
            <ul className="divide-line border-line mt-2 divide-y border-b">
              {addons.map((a) => (
                <li key={a.id}>
                  <label className="flex min-h-12 items-center gap-3 py-1">
                    <input
                      type="checkbox"
                      name="addon_ids"
                      value={a.id}
                      defaultChecked={initial.addon_ids.includes(a.id)}
                      className="size-5 shrink-0 accent-[var(--accent)]"
                    />
                    <span
                      className={`flex-1 ${a.is_active ? "" : "text-ink-soft"}`}
                    >
                      {a.name}
                      {!a.is_active && " · nonaktif"}
                    </span>
                    <span className="text-ink-soft text-sm tabular-nums">
                      {a.price > 0 ? `+${formatRupiah(a.price)}` : "Gratis"}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm">
              <Link
                href="/dashboard/menu/addon/baru"
                className="text-ink-soft font-medium underline underline-offset-2"
              >
                Buat add-on baru
              </Link>
            </p>
          </>
        )}
      </fieldset>
      <label className="flex min-h-11 items-center gap-3 font-semibold">
        <input
          type="checkbox"
          name="is_active"
          defaultChecked={initial.is_active}
          className="size-5 accent-[var(--accent)]"
        />
        Aktif di katalog
      </label>
      <div className="border-line bg-frame sticky bottom-0 -mx-4 flex gap-2 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:-mx-8 lg:px-8">
        <Link
          href="/dashboard/menu"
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
