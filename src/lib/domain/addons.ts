/** Salinan add-on di pesanan (order_items.addons), dan add-on yang ditawarkan di menu. */
export type AddonSnap = { id: string; name: string; price: number };

/** Jumlah harga add-on satu porsi. */
export function addonsPrice(addons: readonly { price: number }[] = []): number {
  return addons.reduce((sum, a) => sum + a.price, 0);
}

/** Harga satu porsi: harga menu + add-on. Sama dengan perhitungan subtotal di database. */
export function unitPrice(line: {
  price: number;
  addons?: readonly { price: number }[];
}): number {
  return line.price + addonsPrice(line.addons);
}

/** "Dimsum + Mentai, Ekstra keju" untuk baris ringkas (kartu, rekap, WhatsApp). */
export function lineName(
  name: string,
  addons: readonly { name: string }[] = [],
): string {
  return addons.length
    ? `${name} + ${addons.map((a) => a.name).join(", ")}`
    : name;
}

/** Membaca kolom jsonb order_items.addons dengan aman. */
export function parseAddons(value: unknown): AddonSnap[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((a) =>
    a &&
    typeof a === "object" &&
    typeof a.id === "string" &&
    typeof a.name === "string" &&
    typeof a.price === "number"
      ? [{ id: a.id, name: a.name, price: a.price }]
      : [],
  );
}
