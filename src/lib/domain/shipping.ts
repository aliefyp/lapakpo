/** Cara ongkir PO untuk pesanan diantar (lihat migrasi 20261027000000). */
export type ShippingMode = "flat" | "dinamis";

type ShippingOrder = {
  fulfillment: "pickup" | "delivery";
  /** NULL = belum diisi owner (PO dinamis); 0 = gratis ongkir. Lihat migrasi 20261122000000. */
  shipping_fee: number | null;
  status?: string;
};

/** Ongkir masih menunggu owner: pesanan diantar yang ongkirnya belum diisi. */
export function shippingPending(order: ShippingOrder): boolean {
  return (
    order.fulfillment === "delivery" &&
    order.shipping_fee === null &&
    order.status !== "batal"
  );
}

/** Ongkir gratis: pesanan diantar dengan ongkir tercatat 0 (PO flat tanpa nominal, atau diisi owner). */
export function shippingFree(order: ShippingOrder): boolean {
  return order.fulfillment === "delivery" && order.shipping_fee === 0;
}
