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
  if (!label) errors.label = "Isi varian dibedakan menurut apa, mis. Ukuran.";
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
    to: Math.max(...prices),
    // Semua varian berharga sama: tampilkan harga biasa, bukan "mulai".
    uniform: prices.every((p) => p === min),
    soldOut: variants.length > 0 && variants.every((v) => v.remaining === 0),
  };
}

/** Info varian pada satu item menu PO; null untuk menu biasa. */
export type VariantInfo = {
  groupId: string;
  groupName: string;
  groupDescription: string | null;
  groupPhotoUrl: string | null;
  /** Nama pilihan induknya, mis. "Ukuran". */
  label: string;
  /** Nama varian itu sendiri, mis. "M". */
  name: string;
};

export type MenuEntry<T> =
  | { kind: "item"; item: T }
  | { kind: "group"; id: string; info: VariantInfo; variants: T[] };

/**
 * Menu PO menjadi baris-baris halaman toko: menu biasa tetap satu baris, dan varian satu induk
 * digabung menjadi satu baris di tempat varian pertamanya muncul. Urutan input dipertahankan.
 */
export function groupMenuItems<T extends { variant: VariantInfo | null }>(
  items: T[],
): MenuEntry<T>[] {
  const entries: MenuEntry<T>[] = [];
  const groups = new Map<string, Extract<MenuEntry<T>, { kind: "group" }>>();
  for (const item of items) {
    if (!item.variant) {
      entries.push({ kind: "item", item });
      continue;
    }
    const existing = groups.get(item.variant.groupId);
    if (existing) existing.variants.push(item);
    else {
      const group = {
        kind: "group" as const,
        id: item.variant.groupId,
        info: item.variant,
        variants: [item],
      };
      groups.set(group.id, group);
      entries.push(group);
    }
  }
  return entries;
}

/**
 * Keterangan di bawah baris varian pada lembar pilihan: mengapa tombol tambah berhenti, atau apa yang
 * sudah ada di keranjang. `limit` menandai batas sisa (ditampilkan lebih tegas). Varian habis sudah
 * ditandai "Habis" di barisnya, jadi tidak perlu keterangan lagi.
 */
export function variantHint({
  remaining,
  inCart,
  qty,
}: {
  remaining: number | null;
  inCart: number;
  /** Jumlah yang sedang dipilih di lembar, belum masuk keranjang. */
  qty: number;
}): { text: string; limit: boolean } | null {
  if (remaining === 0) return null;
  if (remaining !== null) {
    const room = Math.max(remaining - inCart, 0);
    if (room === 0)
      return {
        text: `Semua sisa (${remaining}) sudah ada di keranjang Anda`,
        limit: true,
      };
    if (qty >= room)
      return {
        text: `Batas sisa tercapai${inCart > 0 ? `, ${inCart} sudah di keranjang` : ""}`,
        limit: true,
      };
  }
  if (inCart > 0) return { text: `${inCart} sudah di keranjang`, limit: false };
  return null;
}

/** Ringkasan isi keranjang untuk satu menu bervarian: "S 1, M 2". Kosong bila tidak ada. */
export function cartBreakdown(lines: { name: string; qty: number }[]): string {
  return lines
    .filter((l) => l.qty > 0)
    .map((l) => `${l.name} ${l.qty}`)
    .join(", ");
}
