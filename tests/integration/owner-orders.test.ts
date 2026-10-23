import { describe, expect, it } from "vitest";
import {
  DEMO_OWNER,
  admin,
  anon,
  createOrder,
  createPo,
  getTestStore,
  isoDate,
  orderArgs,
  signIn,
} from "./helpers";

async function orderWithBrownies() {
  const db = admin();
  const po = await createPo(db);
  const created = await createOrder(
    db,
    orderArgs({
      p_pre_order_id: po.po.id,
      p_items: [{ po_item_id: po.brownies.id, qty: 2 }],
    }),
  );
  if (!created.ok) throw new Error("order not created");
  return { ...po, orderId: created.order_id };
}

describe("replace_order_items", () => {
  it("keeps the original price for existing lines and recalculates the subtotal", async () => {
    const { po, brownies, nastar, orderId } = await orderWithBrownies();
    await admin()
      .from("po_items")
      .update({ price: 99000 })
      .eq("id", brownies.id);

    const owner = await signIn(DEMO_OWNER.email, DEMO_OWNER.password);
    const { error } = await owner.rpc("replace_order_items", {
      p_order_id: orderId,
      p_items: [
        { po_item_id: brownies.id, qty: 3 },
        { po_item_id: nastar.id, qty: 1 },
      ],
    });
    expect(error).toBeNull();

    const { data } = await owner
      .from("orders")
      .select("subtotal, order_items(po_item_id, price, qty)")
      .eq("id", orderId)
      .single();
    expect(data?.order_items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          po_item_id: brownies.id,
          price: 80000,
          qty: 3,
        }),
        expect.objectContaining({
          po_item_id: nastar.id,
          price: 100000,
          qty: 1,
        }),
      ]),
    );
    expect(data?.subtotal).toBe(340000);
    expect(po.id).toBeTruthy();
  });

  it("is refused for other owners and guests", async () => {
    const { brownies, orderId } = await orderWithBrownies();
    const email = `lain-${crypto.randomUUID()}@demo.larisin.id`;
    await admin().auth.admin.createUser({
      email,
      password: "rahasia123",
      email_confirm: true,
    });
    const stranger = await signIn(email, "rahasia123");
    const { error } = await stranger.rpc("replace_order_items", {
      p_order_id: orderId,
      p_items: [{ po_item_id: brownies.id, qty: 9 }],
    });
    expect(error).not.toBeNull();

    const { error: guestError } = await anon().rpc("replace_order_items", {
      p_order_id: orderId,
      p_items: [],
    });
    expect(guestError).not.toBeNull();

    const { data } = await admin()
      .from("order_items")
      .select("qty")
      .eq("order_id", orderId);
    expect(data).toEqual([{ qty: 2 }]);
  });
});

describe("create_manual_order", () => {
  it("creates a manual order beyond quota and requires at least one item", async () => {
    const { po, brownies } = await createPo(admin(), {}, 1);
    const { storeId } = await getTestStore();
    const owner = await signIn(DEMO_OWNER.email, DEMO_OWNER.password);
    const order = {
      store_id: storeId,
      pre_order_id: po.id,
      customer_name: "Bu Ani",
      customer_wa: "6282222222222",
      fulfillment: "pickup",
      delivery_date: isoDate(3),
      payment_status: "dp",
      paid_amount: 50000,
    };

    const { data, error } = await owner.rpc("create_manual_order", {
      p_order: order,
      p_items: [{ po_item_id: brownies.id, qty: 5 }],
    });
    expect(error).toBeNull();
    const result = data as { order_id: string; code: string };
    expect(result.code).toMatch(/^[2-9A-Z]{5}$/);
    const { data: saved } = await owner
      .from("orders")
      .select("source, status, subtotal, payment_status, paid_amount")
      .eq("id", result.order_id)
      .single();
    expect(saved).toEqual({
      source: "manual",
      status: "dikonfirmasi",
      subtotal: 400000,
      payment_status: "dp",
      paid_amount: 50000,
    });

    const { error: emptyError } = await owner.rpc("create_manual_order", {
      p_order: order,
      p_items: [],
    });
    expect(emptyError?.message).toContain("minimal satu menu");
  });
});
