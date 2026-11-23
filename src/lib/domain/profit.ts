/**
 * Laba kotor satu PO dari salinan harga dan HPP di pesanan. Lihat docs/hpp.md.
 * Pesanan batal tidak dihitung; ongkir tidak dihitung (diteruskan ke kurir).
 */

export type ProfitAddon = {
  id: string;
  name: string;
  price: number;
  /** Salinan HPP saat baris dibuat; null = belum diisi saat itu. */
  hpp: number | null;
};

export type ProfitLine = {
  /** Menu katalog baris ini, untuk HPP saat ini dan tautan ke form menu. */
  productId: string | null;
  productName: string;
  qty: number;
  price: number;
  hpp: number | null;
  addons: ProfitAddon[];
};

export type ProfitOrder = {
  status: string;
  discount: number;
  lines: ProfitLine[];
};

/** HPP saat ini dari katalog, dipakai bila salinan di pesanan kosong. */
export type CurrentCosts = {
  products: ReadonlyMap<string, number>;
  addons: ReadonlyMap<string, number>;
};

export type Missing = { id: string; name: string };

export type PoProfit = {
  orders: number;
  /** Nilai pesanan: harga menu + add-on dikurangi diskon. */
  revenue: number;
  /** Modal dari baris yang HPP-nya diketahui. */
  cost: number;
  profit: number;
  /** Laba ÷ nilai pesanan; null bila nilai pesanan 0. */
  margin: number | null;
  /** Semua baris punya HPP; bila tidak, laba hanya perkiraan sementara. */
  complete: boolean;
  /** Tidak ada satu pun HPP yang diketahui. */
  noCost: boolean;
  missingProducts: Missing[];
  missingAddons: Missing[];
};

export function poProfit(
  orders: readonly ProfitOrder[],
  current: CurrentCosts,
): PoProfit {
  let revenue = 0;
  let cost = 0;
  let known = 0;
  let count = 0;
  const missingProducts = new Map<string, string>();
  const missingAddons = new Map<string, string>();

  for (const order of orders) {
    if (order.status === "batal") continue;
    count += 1;
    revenue -= order.discount;
    for (const line of order.lines) {
      if (line.qty <= 0) continue;
      const addonsPrice = line.addons.reduce((sum, a) => sum + a.price, 0);
      revenue += line.qty * (line.price + addonsPrice);

      const hpp =
        line.hpp ??
        (line.productId ? current.products.get(line.productId) : undefined);
      if (hpp === undefined) {
        missingProducts.set(
          line.productId ?? line.productName,
          line.productName,
        );
      } else {
        cost += line.qty * hpp;
        known += 1;
      }
      for (const addon of line.addons) {
        const addonHpp = addon.hpp ?? current.addons.get(addon.id);
        if (addonHpp === undefined) missingAddons.set(addon.id, addon.name);
        else {
          cost += line.qty * addonHpp;
          known += 1;
        }
      }
    }
  }

  const profit = revenue - cost;
  const toList = (m: Map<string, string>) =>
    [...m].map(([id, name]) => ({ id, name }));
  return {
    orders: count,
    revenue,
    cost,
    profit,
    margin: revenue > 0 ? profit / revenue : null,
    complete: missingProducts.size === 0 && missingAddons.size === 0,
    noCost: known === 0,
    missingProducts: toList(missingProducts),
    missingAddons: toList(missingAddons),
  };
}
