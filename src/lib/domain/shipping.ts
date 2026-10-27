/** Cara ongkir PO untuk pesanan diantar (lihat migrasi 20261027000000). */
export type ShippingMode = "flat" | "dinamis";

type ShippingOrder = {
  fulfillment: "pickup" | "delivery";
  shipping_fee: number;
  status?: string;
};

/**
 * Ongkir masih menunggu owner: pesanan diantar di PO dinamis yang ongkirnya belum diisi. Di PO
 * flat ongkir sudah tercatat saat checkout, jadi 0 berarti gratis, bukan "belum diisi".
 */
export function shippingPending(
  order: ShippingOrder,
  mode: ShippingMode = "dinamis",
): boolean {
  return (
    order.fulfillment === "delivery" &&
    order.shipping_fee === 0 &&
    mode === "dinamis" &&
    order.status !== "batal"
  );
}

/** Ongkir gratis: pesanan diantar di PO flat tanpa nominal. */
export function shippingFree(
  order: ShippingOrder,
  mode: ShippingMode = "dinamis",
): boolean {
  return (
    order.fulfillment === "delivery" &&
    order.shipping_fee === 0 &&
    mode === "flat"
  );
}
