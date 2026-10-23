export type QuotaItem = { id: string; quota_per_date: number | null };
export type Usage = { po_item_id: string; used: number };

/** Sisa kuota per menu untuk satu tanggal; null berarti tanpa batas. */
export function remainingByItem(
  items: QuotaItem[],
  usage: Usage[],
): Map<string, number | null> {
  const used = new Map(usage.map((u) => [u.po_item_id, u.used]));
  return new Map(
    items.map((item) => [
      item.id,
      item.quota_per_date === null
        ? null
        : Math.max(item.quota_per_date - (used.get(item.id) ?? 0), 0),
    ]),
  );
}

/** Batas qty yang boleh dipilih pemesan untuk satu menu. */
export function maxSelectable(remaining: number | null, cap = 99): number {
  return remaining === null ? cap : Math.min(remaining, cap);
}
