"use client";

import { useEffect } from "react";
import { clearCart } from "@/lib/cart/store";

/** Mengosongkan keranjang PO setelah pesanan berhasil dibuat. */
export function ClearCart({ poId }: { poId: string }) {
  useEffect(() => clearCart(poId), [poId]);
  return null;
}
