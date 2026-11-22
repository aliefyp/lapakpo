import { unitPrice } from "./addons";

/** Satu baris pesanan; harga add-on (bila ada) ditambahkan per porsi. */
export type PricedLine = {
  price: number;
  qty: number;
  addons?: readonly { price: number }[];
};

export type PaymentStatus = "belum_bayar" | "dp" | "lunas";

export function subtotal(lines: PricedLine[]): number {
  return lines.reduce((sum, line) => sum + unitPrice(line) * line.qty, 0);
}

/** Rincian tagihan, sama dengan kolom subtotal/total di tabel orders. */
export function orderTotals(input: {
  lines: PricedLine[];
  shippingFee?: number | null;
  discount?: number;
  paymentStatus?: PaymentStatus;
  paidAmount?: number;
}) {
  const sub = subtotal(input.lines);
  const total = sub + (input.shippingFee ?? 0) - (input.discount ?? 0);
  const paid =
    input.paymentStatus === "lunas"
      ? total
      : input.paymentStatus === "dp"
        ? Math.min(input.paidAmount ?? 0, total)
        : 0;
  return { subtotal: sub, total, paid, due: Math.max(total - paid, 0) };
}
