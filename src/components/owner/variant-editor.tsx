"use client";

import { Plus, Trash2 } from "lucide-react";
import type { GroupErrors } from "@/lib/domain/variants";
import { VARIANT_NAME_MAX } from "@/lib/domain/variants";
import { Field, MoneyInput, inputClass } from "./fields";
import { HppField } from "./hpp-field";
import { PhotoInput } from "./photo-input";
import { secondaryButton, textAction } from "./ui";

export type VariantRow = {
  /** Kunci tampilan yang stabil; bukan id database. */
  key: string;
  /** Ada bila varian sudah tersimpan; baris baru tidak punya. */
  id?: string;
  name: string;
  price: string;
  /** Modal per porsi; kosong = belum diisi. */
  hpp: string;
  photo_path: string;
  is_active: boolean;
};

/** Daftar varian satu menu: nama, harga dasar, modal per porsi, foto opsional, dan tampil/sembunyi. */
export function VariantEditor({
  rows,
  onChange,
  onAdd,
  storeId,
  publicBase,
  errors,
}: {
  rows: VariantRow[];
  onChange: (rows: VariantRow[]) => void;
  onAdd: () => void;
  storeId: string;
  publicBase: string;
  errors: GroupErrors | null;
}) {
  const update = (key: string, patch: Partial<VariantRow>) =>
    onChange(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  return (
    <div>
      <ul className="space-y-4">
        {rows.map((row, index) => {
          const err = errors?.rows[index] ?? {};
          return (
            <li
              key={row.key}
              className="border-line bg-ground overflow-hidden rounded-2xl border"
            >
              <div className="border-line bg-field/70 flex items-center justify-between gap-2 border-b pr-1 pl-4">
                <h3 className="flex min-w-0 items-baseline gap-2 text-sm font-semibold">
                  Varian {index + 1}
                  {row.name.trim() && (
                    <span className="text-ink-soft min-w-0 truncate font-normal">
                      {row.name.trim()}
                    </span>
                  )}
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    onChange(rows.filter((r) => r.key !== row.key))
                  }
                  disabled={rows.length <= 2}
                  className={`${textAction} shrink-0 disabled:opacity-40`}
                >
                  <Trash2 aria-hidden className="size-4" />
                  Hapus
                  <span className="sr-only">
                    {" "}
                    varian {row.name || index + 1}
                  </span>
                </button>
              </div>
              <div className="space-y-3 p-4">
                <div className="grid grid-cols-2 gap-3">
                  <Field
                    label="Nama varian"
                    required
                    htmlFor={`varian-nama-${row.key}`}
                    error={err.name}
                  >
                    <input
                      id={`varian-nama-${row.key}`}
                      value={row.name}
                      maxLength={VARIANT_NAME_MAX}
                      placeholder="Mis. M"
                      onChange={(e) =>
                        update(row.key, { name: e.target.value })
                      }
                      aria-invalid={Boolean(err.name)}
                      className={inputClass}
                    />
                  </Field>
                  <Field
                    label="Harga dasar"
                    required
                    htmlFor={`varian-harga-${row.key}`}
                    error={err.price}
                  >
                    <MoneyInput
                      id={`varian-harga-${row.key}`}
                      name=""
                      value={row.price}
                      onChange={(price) => update(row.key, { price })}
                    />
                  </Field>
                </div>
                <HppField
                  id={`varian-hpp-${row.key}`}
                  name=""
                  compact
                  value={row.hpp}
                  onChange={(hpp) => update(row.key, { hpp })}
                  price={
                    row.price.replace(/\D/g, "")
                      ? Number(row.price.replace(/\D/g, ""))
                      : null
                  }
                />
                <PhotoInput
                  name={`variant_photo_${row.key}`}
                  storeId={storeId}
                  initialPath={row.photo_path || null}
                  publicBase={publicBase}
                  label="Foto varian (opsional)"
                  prefix="varian"
                />
              </div>
              <div className="border-line border-t px-4">
                <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={row.is_active}
                    onChange={(e) =>
                      update(row.key, { is_active: e.target.checked })
                    }
                    className="size-5 shrink-0 accent-[var(--accent)]"
                  />
                  Tampil di toko
                </label>
              </div>
            </li>
          );
        })}
      </ul>
      {errors?.variants && (
        <p role="alert" className="text-danger mt-2 text-sm font-semibold">
          {errors.variants}
        </p>
      )}
      <p className="text-ink-soft mt-3 text-sm">
        Varian yang sudah pernah dipakai di PO tidak dihapus, hanya
        disembunyikan.
      </p>
      <button
        type="button"
        onClick={onAdd}
        className={`${secondaryButton} mt-3`}
      >
        <Plus aria-hidden className="size-4" />
        Tambah varian
      </button>
    </div>
  );
}
