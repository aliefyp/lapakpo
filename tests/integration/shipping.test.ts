import { describe, expect, it } from "vitest";
import { admin, createOrder, createPo, orderArgs } from "./helpers";

async function shippingOf(orderId: string) {
  const { data } = await admin()
    .from("orders")
    .select("shipping_fee, total")
    .eq("id", orderId)
    .single();
  return data;
}

describe("ongkir per PO", () => {
  it("records the flat fee on delivery orders only", async () => {
    const db = admin();
    const { po, nastar } = await createPo(db, {
      shipping_mode: "flat",
      shipping_flat_fee: 10000,
    });
    const delivery = await createOrder(
      db,
      orderArgs({
        p_pre_order_id: po.id,
        p_fulfillment: "delivery",
        p_address: "Jl. Melati 5",
        p_items: [{ po_item_id: nastar.id, qty: 1 }],
      }),
    );
    const pickup = await createOrder(
      db,
      orderArgs({
        p_pre_order_id: po.id,
        p_items: [{ po_item_id: nastar.id, qty: 1 }],
      }),
    );
    if (!delivery.ok || !pickup.ok) throw new Error("pesanan gagal");
    expect(await shippingOf(delivery.order_id)).toEqual({
      shipping_fee: 10000,
      total: 110000,
    });
    expect(await shippingOf(pickup.order_id)).toEqual({
      shipping_fee: 0,
      total: 100000,
    });
  });

  it("leaves the fee for the owner on dynamic POs, the default", async () => {
    const db = admin();
    const { po, nastar } = await createPo(db);
    expect(po.shipping_mode).toBe("dinamis");
    const result = await createOrder(
      db,
      orderArgs({
        p_pre_order_id: po.id,
        p_fulfillment: "delivery",
        p_address: "Jl. Melati 5",
        p_items: [{ po_item_id: nastar.id, qty: 1 }],
      }),
    );
    if (!result.ok) throw new Error(result.error);
    expect(await shippingOf(result.order_id)).toEqual({
      shipping_fee: null,
      total: 100000,
    });

    // Owner boleh mencatat gratis ongkir (0) di PO dinamis; berbeda dari belum diisi.
    await db
      .from("orders")
      .update({ shipping_fee: 0 })
      .eq("id", result.order_id);
    expect(await shippingOf(result.order_id)).toEqual({
      shipping_fee: 0,
      total: 100000,
    });
  });
});
