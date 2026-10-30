/** Batas panjang; nama gabungan "<induk> · <varian>" harus muat dalam 80 karakter (lihat migrasi). */
export const GROUP_NAME_MAX = 50;
export const VARIANT_NAME_MAX = 25;
export const VARIANT_LABEL_MAX = 30;

export type VariantInput = {
  name: string;
  price: string;
  is_active: boolean;
};

export type GroupErrors = {
  name?: string;
  label?: string;
  /** Galat untuk daftar varian secara keseluruhan (jumlah, tidak ada yang tampil). */
  variants?: string;
  /** Galat per baris varian, menurut urutannya di form. */
  rows: Record<number, { name?: string; price?: string }>;
};

/** Periksa isian menu bervarian. Dipakai form (sebelum kirim) dan server action. */
export function validateGroup(input: {
  name: string;
  label: string;
  variants: VariantInput[];
}): GroupErrors | null {
  const errors: GroupErrors = { rows: {} };
  const name = input.name.trim();
  const label = input.label.trim();
  if (!name) errors.name = "Isi nama menu.";
  else if (name.length > GROUP_NAME_MAX)
    errors.name = `Nama menu bervarian maksimal ${GROUP_NAME_MAX} huruf.`;
  if (!label) errors.label = "Isi nama pilihan, mis. Ukuran.";
  else if (label.length > VARIANT_LABEL_MAX)
    errors.label = `Maksimal ${VARIANT_LABEL_MAX} huruf.`;

  const seen = new Map<string, number>();
  input.variants.forEach((variant, index) => {
    const row: { name?: string; price?: string } = {};
    const variantName = variant.name.trim();
    if (!variantName) row.name = "Isi nama varian.";
    else if (variantName.length > VARIANT_NAME_MAX)
      row.name = `Maksimal ${VARIANT_NAME_MAX} huruf.`;
    else if (seen.has(variantName.toLowerCase()))
      row.name = "Nama varian tidak boleh kembar.";
    else seen.set(variantName.toLowerCase(), index);
    if (!variant.price.replace(/\D/g, "")) row.price = "Isi harga.";
    if (row.name || row.price) errors.rows[index] = row;
  });

  if (input.variants.length < 2)
    errors.variants = "Menu bervarian butuh minimal dua varian.";
  else if (!input.variants.some((v) => v.is_active))
    errors.variants = "Minimal satu varian harus tampil.";

  const bad =
    errors.name ||
    errors.label ||
    errors.variants ||
    Object.keys(errors.rows).length > 0;
  return bad ? errors : null;
}

type PriceLike = { price: number; remaining: number | null };

/**
 * Ringkasan satu induk untuk kartu menu pemesan: harga "mulai" dari varian termurah, dan habis bila
 * semua varian habis. Varian tanpa kuota (remaining null) tidak pernah habis.
 */
export function groupSummary(variants: PriceLike[]) {
  const prices = variants.map((v) => v.price);
  const min = Math.min(...prices);
  return {
    from: min,
    // Semua varian berharga sama: tampilkan harga biasa, bukan "mulai".
    uniform: prices.every((p) => p === min),
    soldOut: variants.length > 0 && variants.every((v) => v.remaining === 0),
  };
}
