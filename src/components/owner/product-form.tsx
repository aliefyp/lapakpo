"use client";

import Link from "next/link";
import { startTransition, useActionState, useRef, useState } from "react";
import type { ProductState } from "@/app/dashboard/menu/actions";
import { Field, MoneyInput, inputClass } from "./fields";
import { HppField } from "./hpp-field";
import { FormSection } from "./form-section";
import { EmptyState, Saving, secondaryButton } from "./ui";
import { CirclePlus, Plus } from "lucide-react";
import { useResultToast } from "./use-result-toast";
import { PhotoInput } from "./photo-input";
import { formatRupiah } from "@/lib/domain/format";
import {
  GROUP_NAME_MAX,
  VARIANT_LABEL_MAX,
  validateGroup,
  type GroupErrors,
} from "@/lib/domain/variants";
import { VariantEditor, type VariantRow } from "./variant-editor";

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
    /** Modal per porsi; null = belum diisi. */
    hpp: number | null;
    photo_path: string | null;
    is_active: boolean;
    addon_ids: string[];
    category_id: string | null;
    /** Ada bila menu ini induk dari beberapa varian. */
    group?: {
      label: string;
      variants: Omit<VariantRow, "key">[];
    };
  };
  /** Menu baru boleh dijadikan menu bervarian; menu biasa yang sudah ada tidak. */
  canMakeGroup?: boolean;
  submitLabel: string;
};

/** Dua jenis menu pada form baru; urutannya: biasa dulu. */
const KINDS = [
  [false, "Tanpa varian", "Satu harga untuk semua. Contoh: Brownies Panggang."],
  [
    true,
    "Dengan varian",
    "Pemesan wajib memilih satu varian, masing-masing dengan harga dan kuota sendiri. Contoh: Kaos Polos ukuran S, M, L. Add-on belum bisa dipakai.",
  ],
] as const;

const blankRow = (key: string): VariantRow => ({
  key,
  name: "",
  price: "",
  hpp: "",
  photo_path: "",
  is_active: true,
});

export function ProductForm({
  action,
  storeId,
  publicBase,
  categories,
  addons,
  initial,
  canMakeGroup = false,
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
  const [hpp, setHpp] = useState(
    initial.hpp === null ? "" : String(initial.hpp),
  );
  const err = state.fields ?? {};
  const digitsOf = (v: string) => {
    const d = v.replace(/\D/g, "");
    return d ? Number(d) : null;
  };

  // Menu bervarian: nama pilihan dan daftar varian menggantikan harga dasar.
  const [grouped, setGrouped] = useState(Boolean(initial.group));
  const [label, setLabel] = useState(initial.group?.label ?? "Ukuran");
  const [rows, setRows] = useState<VariantRow[]>(() =>
    initial.group
      ? initial.group.variants.map((v, i) => ({ ...v, key: `e${i}` }))
      : [0, 1].map((i) => blankRow(`n${i}`)),
  );
  const nextKey = useRef(2);
  const [groupErrors, setGroupErrors] = useState<GroupErrors | null>(null);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        if (grouped) {
          const errors = validateGroup({
            name: String(form.get("name") ?? ""),
            label,
            variants: rows.map((r) => ({
              name: r.name,
              price: r.price,
              is_active: r.is_active,
            })),
          });
          setGroupErrors(errors);
          if (errors) return;
          form.set("has_variants", "1");
          form.set("variant_label", label.trim());
          form.set(
            "variants",
            JSON.stringify(
              rows.map((r) => ({
                id: r.id,
                variant_name: r.name.trim(),
                base_price: Number(r.price.replace(/\D/g, "")),
                hpp: digitsOf(r.hpp),
                photo_path: String(
                  form.get(`variant_photo_${r.key}`) ?? r.photo_path,
                ),
                is_active: r.is_active,
              })),
            ),
          );
        }
        startTransition(() => formAction(form));
      }}
      noValidate
      className="space-y-8"
    >
      {state.error && (
        <p
          role="alert"
          className="bg-pill-negative text-pill-negative-ink rounded-xl p-3 text-sm font-medium"
        >
          {state.error}
        </p>
      )}
      {canMakeGroup && (
        <FormSection id="jenis" title="Jenis menu">
          <div role="radiogroup" aria-labelledby="jenis" className="space-y-2">
            {KINDS.map(([value, title, hint]) => (
              <label
                key={title}
                className={`has-focus-visible:outline-accent bg-ground flex cursor-pointer items-start gap-3 rounded-xl border-2 p-3 has-focus-visible:outline-2 ${
                  grouped === value ? "border-ink" : "border-line"
                }`}
              >
                <input
                  type="radio"
                  name="jenis"
                  checked={grouped === value}
                  onChange={() => setGrouped(value)}
                  className="mt-1 size-5 shrink-0"
                />
                <span>
                  <span className="block font-bold">{title}</span>
                  <span className="text-ink-soft block text-sm">{hint}</span>
                </span>
              </label>
            ))}
          </div>
        </FormSection>
      )}

      <FormSection
        id="info"
        title="Info menu"
        description="Yang dilihat pemesan di halaman toko."
      >
        <Field
          label="Nama menu"
          required
          htmlFor="name"
          error={err.name ?? groupErrors?.name}
        >
          <input
            id="name"
            name="name"
            defaultValue={initial.name}
            maxLength={grouped ? GROUP_NAME_MAX : 80}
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
        <PhotoInput
          name="photo_path"
          storeId={storeId}
          initialPath={initial.photo_path}
          publicBase={publicBase}
          label={grouped ? "Foto menu (opsional)" : "Foto (opsional)"}
          prefix="menu"
        />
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
      </FormSection>

      {grouped ? (
        <FormSection
          id="varian"
          title="Varian"
          description="Pemesan wajib memilih satu varian. Harga jual jadi harga awal di PO; kuota diisi di tiap PO."
        >
          <Field
            label="Dibedakan menurut"
            required
            htmlFor="variant_label"
            error={groupErrors?.label}
            hint="Mis. Ukuran, Rasa, atau Warna. Tombol di halaman pemesan memakai kata ini, mis. “Pilih ukuran”."
          >
            <input
              id="variant_label"
              value={label}
              maxLength={VARIANT_LABEL_MAX}
              onChange={(e) => setLabel(e.target.value)}
              className={inputClass}
            />
          </Field>
          <VariantEditor
            rows={rows}
            onChange={setRows}
            onAdd={() => setRows([...rows, blankRow(`n${nextKey.current++}`)])}
            storeId={storeId}
            publicBase={publicBase}
            errors={groupErrors}
          />
        </FormSection>
      ) : (
        <FormSection
          id="harga"
          title="Harga"
          description="Harga awal saat menu dimasukkan ke PO. Harga dan kuota bisa diubah lagi di tiap PO."
        >
          <Field
            label="Harga jual"
            required
            htmlFor="base_price"
            error={err.price}
          >
            <MoneyInput id="base_price" value={price} onChange={setPrice} />
          </Field>
          <HppField
            id="hpp"
            value={hpp}
            onChange={setHpp}
            price={digitsOf(price)}
          />
        </FormSection>
      )}

      {!grouped && (
        <FormSection
          id="addon"
          title="Add-on"
          description="Tambahan yang bisa dipilih pemesan untuk menu ini, mis. mentai atau ekstra keju."
        >
          {addons.length === 0 ? (
            <EmptyState
              compact
              level={3}
              icon={CirclePlus}
              title="Belum ada add-on"
              action={
                <Link
                  href="/dashboard/menu/addon/baru"
                  className={secondaryButton}
                >
                  <Plus aria-hidden className="size-4" />
                  Buat add-on
                </Link>
              }
            >
              Mis. mentai atau ekstra keju. Setelah dibuat, pasang di sini.
            </EmptyState>
          ) : (
            <div>
              <input type="hidden" name="addons_present" value="1" />
              <ul className="divide-line border-line divide-y border-b">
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
                        {!a.is_active && " (nonaktif)"}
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
            </div>
          )}
        </FormSection>
      )}

      <FormSection id="status" title="Tampil di katalog">
        <label className="flex min-h-11 items-start gap-3">
          <input
            type="checkbox"
            name="is_active"
            defaultChecked={initial.is_active}
            className="mt-1 size-5 accent-[var(--accent)]"
          />
          <span>
            <span className="block font-medium">Aktif di katalog</span>
            <span className="text-ink-soft block text-sm">
              Menu yang tidak aktif tidak bisa dipilih saat membuat PO baru.
            </span>
          </span>
        </label>
      </FormSection>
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
