"use client";

import { useEffect, useSyncExternalStore } from "react";
import { pruneCart, type Cart } from "./lines";

export type { Cart } from "./lines";

/** Keranjang per PO (kunci baris → qty, lihat lines.ts). Disimpan di HP pemesan. */

const EMPTY: Cart = {};
const cache = new Map<string, Cart>();
const listeners = new Set<() => void>();

const storageKey = (poId: string) => `larisin:cart:${poId}`;

function read(poId: string): Cart {
  const cached = cache.get(poId);
  if (cached) return cached;
  let cart: Cart = EMPTY;
  try {
    const raw = window.localStorage.getItem(storageKey(poId));
    if (raw) cart = JSON.parse(raw) as Cart;
  } catch {
    // Penyimpanan diblokir atau rusak: mulai dengan keranjang kosong.
  }
  cache.set(poId, cart);
  return cart;
}

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key?.startsWith("larisin:cart:")) {
      cache.clear();
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Ubah qty satu baris keranjang (`key` dari lineKey). */
export function setQty(poId: string, key: string, qty: number) {
  updateCart(poId, (cart) => {
    const next = { ...cart };
    if (qty > 0) next[key] = qty;
    else delete next[key];
    return next;
  });
}

/** Ganti isi keranjang lewat fungsi murni dari lines.ts (addLine, capItem, dropAddon). */
export function updateCart(poId: string, change: (cart: Cart) => Cart) {
  const current = read(poId);
  const next = change(current);
  if (JSON.stringify(next) === JSON.stringify(current)) return;
  cache.set(poId, next);
  try {
    window.localStorage.setItem(storageKey(poId), JSON.stringify(next));
  } catch {
    // Tetap jalan di memori bila penyimpanan tidak tersedia.
  }
  emit();
}

export function clearCart(poId: string) {
  cache.set(poId, EMPTY);
  try {
    window.localStorage.removeItem(storageKey(poId));
  } catch {}
  emit();
}

/** Rapikan keranjang terhadap menu PO yang sedang tampil. */
export function usePrunedCart(poId: string, poItemIds: readonly string[]) {
  const key = poItemIds.join(",");
  useEffect(() => {
    updateCart(poId, (cart) => pruneCart(cart, key ? key.split(",") : []));
  }, [poId, key]);
}

export function useCart(poId: string): Cart {
  return useSyncExternalStore(
    subscribe,
    () => read(poId),
    () => EMPTY,
  );
}
