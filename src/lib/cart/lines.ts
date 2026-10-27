import type { AddonSnap } from "@/lib/domain/addons";

/**
 * Keranjang: kunci baris → qty. Kunci baris adalah po_item_id, ditambah id add-on terurut bila
 * ada ("<po_item_id>+<addon>.<addon>"). Keranjang lama (hanya po_item_id) otomatis terbaca sebagai
 * baris tanpa add-on.
 */
export type Cart = Record<string, number>;
export type CartLine = {
  key: string;
  poItemId: string;
  addonIds: string[];
  qty: number;
};

export function lineKey(poItemId: string, addonIds: readonly string[] = []) {
  const ids = [...new Set(addonIds)].sort();
  return ids.length ? `${poItemId}+${ids.join(".")}` : poItemId;
}

export function parseLine(key: string, qty: number): CartLine {
  const [poItemId, rest] = key.split("+");
  return { key, poItemId, addonIds: rest ? rest.split(".") : [], qty };
}

export function cartLines(cart: Cart): CartLine[] {
  return Object.entries(cart)
    .filter(([, qty]) => qty > 0)
    .map(([key, qty]) => parseLine(key, qty));
}

/** Total porsi satu menu di semua barisnya (kuota dihitung per menu). */
export function itemQty(cart: Cart, poItemId: string): number {
  return cartLines(cart)
    .filter((l) => l.poItemId === poItemId)
    .reduce((sum, l) => sum + l.qty, 0);
}

/** Tambah qty ke baris menu + add-on ini (baris yang sama digabung). */
export function addLine(
  cart: Cart,
  poItemId: string,
  addonIds: readonly string[],
  qty: number,
): Cart {
  const key = lineKey(poItemId, addonIds);
  return { ...cart, [key]: (cart[key] ?? 0) + qty };
}

/** Kurangi baris-baris satu menu (dari yang terakhir) sampai totalnya ≤ max. */
export function capItem(cart: Cart, poItemId: string, max: number): Cart {
  const next = { ...cart };
  let over = itemQty(cart, poItemId) - max;
  for (const line of cartLines(cart)
    .filter((l) => l.poItemId === poItemId)
    .reverse()) {
    if (over <= 0) break;
    const cut = Math.min(line.qty, over);
    over -= cut;
    if (line.qty - cut > 0) next[line.key] = line.qty - cut;
    else delete next[line.key];
  }
  return next;
}

/** Lepas satu add-on dari baris menu ini; qty-nya pindah ke baris tanpa add-on itu. */
export function dropAddon(cart: Cart, poItemId: string, addonId: string): Cart {
  let next: Cart = { ...cart };
  for (const line of cartLines(cart)) {
    if (line.poItemId !== poItemId || !line.addonIds.includes(addonId))
      continue;
    delete next[line.key];
    next = addLine(
      next,
      poItemId,
      line.addonIds.filter((id) => id !== addonId),
      line.qty,
    );
  }
  return next;
}

/**
 * Buang baris yang menunya tidak lagi ada di PO (menu dilepas owner, atau data diganti). Tanpa ini
 * baris itu tak terlihat di layar tetapi ikut terkirim dan membuat pesanan ditolak.
 */
export function pruneCart(cart: Cart, poItemIds: readonly string[]): Cart {
  const known = new Set(poItemIds);
  const next: Cart = {};
  for (const line of cartLines(cart))
    if (known.has(line.poItemId)) next[line.key] = line.qty;
  return next;
}

/** Isi p_items untuk create_order. */
export function orderItems(cart: Cart) {
  return cartLines(cart).map((l) => ({
    po_item_id: l.poItemId,
    qty: l.qty,
    addon_ids: l.addonIds,
  }));
}

/** Baris keranjang beserta menu dan add-on-nya; add-on yang tak lagi ditawarkan masuk `missing`. */
export function resolveLines<
  T extends { id: string; price: number; addons: AddonSnap[] },
>(cart: Cart, items: readonly T[]) {
  const byId = new Map(items.map((i) => [i.id, i]));
  return cartLines(cart).flatMap((line) => {
    const item = byId.get(line.poItemId);
    if (!item) return [];
    const addons = line.addonIds.flatMap((id) => {
      const addon = item.addons.find((a) => a.id === id);
      return addon ? [addon] : [];
    });
    return [
      {
        ...line,
        item,
        addons,
        missing: line.addonIds.length - addons.length,
      },
    ];
  });
}
