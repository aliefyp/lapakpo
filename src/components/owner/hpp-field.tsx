"use client";

import { MoneyInput } from "./fields";

/**
 * Modal per porsi (HPP), opsional (docs/hpp.md). Kosong = belum diisi. Bila harga jual diketahui,
 * petunjuknya berganti menjadi untung per porsi supaya owner langsung melihat hasilnya.
 */
export function HppField({
  id,
  name = id,
  value,
  onChange,
  price,
  compact = false,
}: {
  id: string;
  name?: string;
  value: string;
  onChange: (v: string) => void;
  /** Harga jual per porsi untuk menghitung untung; null bila belum diisi. */
  price: number | null;
  /** Kartu varian: label lebih pendek. */
  compact?: boolean;
}) {
  const digits = value.replace(/\D/g, "");
  const hpp = digits ? Number(digits) : null;
  const gain = hpp !== null && price !== null && price > 0 ? price - hpp : null;
  const rupiah = (n: number) => `Rp ${Math.abs(n).toLocaleString("id-ID")}`;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {compact ? "Modal per porsi" : "Modal per porsi (HPP)"}
        <span className="text-ink-soft font-normal"> · opsional</span>
      </label>
      {/* Kosong berarti belum diisi, bukan 0. */}
      <MoneyInput
        id={id}
        name={name}
        value={value}
        onChange={onChange}
        placeholder="Belum diisi"
      />
      <p
        aria-live="polite"
        className={`mt-1.5 text-sm ${gain !== null && gain < 0 ? "text-danger font-medium" : "text-ink-soft"}`}
      >
        {gain === null
          ? compact
            ? "Hanya terlihat oleh Anda."
            : "Bahan + kemasan untuk satu porsi. Hanya terlihat oleh Anda, untuk menghitung laba PO."
          : gain < 0
            ? `Rugi ${rupiah(gain)} per porsi.`
            : `Untung ${rupiah(gain)} per porsi (${Math.round((gain / price!) * 100)}%).`}
      </p>
    </div>
  );
}
