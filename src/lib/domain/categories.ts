/** Kategori menu (judul pengelompok); urutan mengikuti `sort`, lalu nama. */
export type Category = {
  id: string;
  name: string;
  description: string | null;
  sort: number;
};

export type Grouped<T> = { category: Category | null; items: T[] };

/**
 * Kelompokkan menu per kategori, urut kategori; urutan menu di dalamnya dipertahankan. Menu
 * tanpa kategori (atau kategorinya tak dikenal) berkumpul di kelompok terakhir (`category: null`).
 * Kategori tanpa menu tidak ikut.
 */
export function groupByCategory<T extends { categoryId: string | null }>(
  items: readonly T[],
  categories: readonly Category[],
): Grouped<T>[] {
  const ordered = [...categories].sort(
    (a, b) => a.sort - b.sort || a.name.localeCompare(b.name, "id"),
  );
  const groups: Grouped<T>[] = ordered
    .map((category) => ({
      category,
      items: items.filter((i) => i.categoryId === category.id),
    }))
    .filter((g) => g.items.length > 0);
  const known = new Set(ordered.map((c) => c.id));
  const rest = items.filter((i) => !i.categoryId || !known.has(i.categoryId));
  if (rest.length > 0) groups.push({ category: null, items: rest });
  return groups;
}
