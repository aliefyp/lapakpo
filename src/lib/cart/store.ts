"use client";

import { useSyncExternalStore } from "react";

/** Keranjang per PO: po_item_id → qty. Disimpan di HP pemesan. */
export type Cart = Record<string, number>;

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

export function setQty(poId: string, poItemId: string, qty: number) {
  const next = { ...read(poId) };
  if (qty > 0) next[poItemId] = qty;
  else delete next[poItemId];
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

export function useCart(poId: string): Cart {
  return useSyncExternalStore(
    subscribe,
    () => read(poId),
    () => EMPTY,
  );
}
