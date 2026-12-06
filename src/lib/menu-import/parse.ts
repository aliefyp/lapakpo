import {
  GROUP_NAME_MAX,
  VARIANT_LABEL_MAX,
  validateGroup,
} from "@/lib/domain/variants";

/**
 * Impor menu dari Excel: satu baris per menu, atau satu baris per varian. Baris dengan kolom varian
 * terisi adalah bagian dari menu bervarian yang namanya sama. Fungsi ini murni (tanpa database dan
 * tanpa file), supaya aturannya bisa diuji dan dipakai sama di pratinjau maupun saat menyimpan.
 */

/** Satu baris setelah dibaca dari berkas; `row` adalah nomor baris di Excel (judul = 1). */
export type ImportRow = {
  row: number;
  name: string;
  category: string;
  description: string;
  price: string;
  variant: string;
  label: string;
  visible: string;
};

export type ImportItem =
  | {
      kind: "single";
      name: string;
      description: string | null;
      price: number;
      category: string | null;
      is_active: boolean;
    }
  | {
      kind: "group";
      name: string;
      label: string;
      description: string | null;
      category: string | null;
      is_active: boolean;
      variants: { name: string; price: number; is_active: boolean }[];
    };

export type ImportPlan = {
  items: ImportItem[];
  /** Dilewati tanpa galat: sudah ada di menu toko. */
  skipped: { name: string; reason: string }[];
  /** Baris atau menu yang tidak bisa diimpor, dengan alasannya. */
  errors: { row: number; name: string; message: string }[];
};

const NAME_MAX = 80;
const DESCRIPTION_MAX = 300;
const CATEGORY_MAX = 60;
const PRICE_MAX = 1_000_000_000;

const key = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/** Harga dari sel: angka, atau teks dengan titik/koma pemisah ribuan ("45.000"). */
export function parsePrice(value: string): number | null {
  const digits = value.replace(/\D/g, "");
  if (!digits) return null;
  return Math.min(Number(digits), PRICE_MAX);
}

/** Kolom tampil: kosong berarti tampil; "tidak", "0", "false", "no" berarti disembunyikan. */
export function parseVisible(value: string): boolean {
  return !["tidak", "0", "false", "no", "n"].includes(
    value.trim().toLowerCase(),
  );
}

export function parseMenuRows(
  rows: ImportRow[],
  existing: { names: string[] },
): ImportPlan {
  const plan = {
    items: [] as ImportItem[],
    skipped: [] as ImportPlan["skipped"],
  };
  const errors: { row: number; message: string }[] = [];
  const taken = new Set(existing.names.map(key));

  // Baris kosong (tidak ada isian sama sekali) diabaikan, seperti baris kosong di bawah tabel.
  const filled = rows.filter((r) =>
    [r.name, r.category, r.description, r.price, r.variant, r.label].some(
      (v) => v.trim() !== "",
    ),
  );

  // Kelompokkan per nama, urut kemunculan pertama.
  const groups = new Map<string, ImportRow[]>();
  for (const r of filled) {
    const k = key(r.name);
    if (!k) {
      errors.push({ row: r.row, message: "Isi nama menu." });
      continue;
    }
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }

  for (const [k, members] of groups) {
    const name = members[0].name.trim();

    if (taken.has(k)) {
      plan.skipped.push({ name, reason: "Sudah ada di menu toko." });
      continue;
    }

    const before = errors.length;
    const hasVariant = members.some((r) => r.variant.trim() !== "");
    const allVariant = members.every((r) => r.variant.trim() !== "");

    if (hasVariant && !allVariant) {
      for (const r of members.filter((m) => !m.variant.trim()))
        errors.push({
          row: r.row,
          message: "Kolom varian harus diisi di semua baris menu ini.",
        });
      continue;
    }

    // Kategori, label, dan deskripsi diambil dari baris pertama; baris lain harus sama.
    const first = members[0];
    const categories = new Set(members.map((r) => key(r.category)));
    if (categories.size > 1) {
      for (const r of members.slice(1))
        if (key(r.category) !== key(first.category))
          errors.push({
            row: r.row,
            message: "Kategori harus sama di semua baris menu ini.",
          });
    }
    const category = first.category.trim() || null;
    if (category && category.length > CATEGORY_MAX)
      errors.push({
        row: first.row,
        message: `Nama kategori maksimal ${CATEGORY_MAX} huruf.`,
      });
    const description = first.description.trim() || null;
    if (description && description.length > DESCRIPTION_MAX)
      errors.push({
        row: first.row,
        message: `Deskripsi maksimal ${DESCRIPTION_MAX} huruf.`,
      });

    if (!hasVariant) {
      if (members.length > 1) {
        for (const r of members.slice(1))
          errors.push({
            row: r.row,
            message:
              "Nama menu ini kembar. Untuk menu bervarian, isi kolom varian.",
          });
        continue;
      }
      if (name.length > NAME_MAX) {
        errors.push({
          row: first.row,
          message: `Nama menu maksimal ${NAME_MAX} huruf.`,
        });
        continue;
      }
      const price = parsePrice(first.price);
      if (price === null) {
        errors.push({ row: first.row, message: "Isi harga angka." });
        continue;
      }
      if (errors.length > before) continue;
      plan.items.push({
        kind: "single",
        name,
        description,
        price,
        category,
        is_active: parseVisible(first.visible),
      });
      continue;
    }

    // Menu bervarian: aturan yang sama dengan form menu.
    const label = first.label.trim();
    const labels = new Set(members.map((r) => key(r.label)));
    if (labels.size > 1)
      errors.push({
        row: first.row,
        message: "Label varian harus sama di semua baris menu ini.",
      });
    if (!label)
      errors.push({
        row: first.row,
        message: "Isi label varian, mis. Ukuran.",
      });
    else if (label.length > VARIANT_LABEL_MAX)
      errors.push({
        row: first.row,
        message: `Label varian maksimal ${VARIANT_LABEL_MAX} huruf.`,
      });
    if (name.length > GROUP_NAME_MAX)
      errors.push({
        row: first.row,
        message: `Nama menu bervarian maksimal ${GROUP_NAME_MAX} huruf.`,
      });

    const variants = members.map((r) => ({
      name: r.variant.trim(),
      price: r.price,
      is_active: parseVisible(r.visible),
    }));
    const invalid = validateGroup({
      name,
      label,
      variants: variants.map((v) => ({
        name: v.name,
        price: v.price.replace(/\D/g, "") ? v.price : "",
        is_active: v.is_active,
      })),
    });
    if (invalid) {
      if (invalid.variants)
        errors.push({ row: first.row, message: invalid.variants });
      for (const [index, rowError] of Object.entries(invalid.rows)) {
        const r = members[Number(index)];
        const message = rowError.name ?? rowError.price;
        if (r && message) errors.push({ row: r.row, message });
      }
      continue;
    }
    // Harga per varian dibaca setelah validasi isian kosong.
    const priced = members.map((r) => parsePrice(r.price));
    if (priced.some((p) => p === null)) {
      members.forEach((r, i) => {
        if (priced[i] === null)
          errors.push({ row: r.row, message: "Isi harga angka." });
      });
      continue;
    }
    if (errors.length > before) continue;

    plan.items.push({
      kind: "group",
      name,
      label,
      description,
      category,
      is_active: variants.some((v) => v.is_active),
      variants: variants.map((v, i) => ({
        name: v.name,
        price: priced[i]!,
        is_active: v.is_active,
      })),
    });
  }

  // Setiap galat membawa nama menu di baris itu, supaya owner tahu baris mana yang dimaksud.
  const nameByRow = new Map(rows.map((r) => [r.row, r.name.trim()]));
  return {
    ...plan,
    errors: errors.map((e) => ({ ...e, name: nameByRow.get(e.row) ?? "" })),
  };
}
