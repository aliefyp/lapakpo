import { describe, expect, it } from "vitest";
import {
  DEMO_OWNER,
  DEMO_STORE_ID,
  admin,
  createOrder,
  createPo,
  getTestStore,
  orderArgs,
  signIn,
} from "./helpers";

describe("save_po_items", () => {
  it("adds, updates and removes PO menu items", async () => {
    const { po, brownies } = await createPo(admin());
    const store = await getTestStore();
    const owner = await signIn(DEMO_OWNER.email, DEMO_OWNER.password);

    const { error } = await owner.rpc("save_po_items", {
      p_pre_order_id: po.id,
      p_items: [
        { product_id: store.nastar, price: 110000, quota_per_date: 0, sort: 1 },
      ],
    });
    expect(error).toBeNull();
    const { data } = await owner
      .from("po_items")
      .select("product_id, price, quota_per_date")
      .eq("pre_order_id", po.id);
    expect(data).toEqual([
      { product_id: store.nastar, price: 110000, quota_per_date: null },
    ]);
    expect(brownies.id).toBeTruthy();
  });

  it("refuses to remove a menu item that already has orders", async () => {
    const db = admin();
    const { po, brownies } = await createPo(db);
    const store = await getTestStore();
    const created = await createOrder(
      db,
      orderArgs({
        p_pre_order_id: po.id,
        p_items: [{ po_item_id: brownies.id, qty: 1 }],
      }),
    );
    expect(created.ok).toBe(true);

    const owner = await signIn(DEMO_OWNER.email, DEMO_OWNER.password);
    const { error } = await owner.rpc("save_po_items", {
      p_pre_order_id: po.id,
      p_items: [
        { product_id: store.nastar, price: 100000, quota_per_date: 0, sort: 1 },
      ],
    });
    expect(error?.message).toContain("Brownies Panggang");
    const { count } = await db
      .from("po_items")
      .select("*", { count: "exact", head: true })
      .eq("pre_order_id", po.id);
    expect(count).toBe(2);
  });
});

describe("storage bucket toko", () => {
  const png = new Blob(
    [
      Uint8Array.from(
        atob(
          "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
        ),
        (c) => c.charCodeAt(0),
      ),
    ],
    { type: "image/png" },
  );

  it("lets owners upload only into their own store folder", async () => {
    const owner = await signIn(DEMO_OWNER.email, DEMO_OWNER.password);
    const own = await owner.storage
      .from("toko")
      .upload(`${DEMO_STORE_ID}/tes-${crypto.randomUUID()}.png`, png);
    expect(own.error).toBeNull();

    const email = `lain-${crypto.randomUUID()}@demo.larisin.id`;
    await admin().auth.admin.createUser({
      email,
      password: "rahasia123",
      email_confirm: true,
    });
    const stranger = await signIn(email, "rahasia123");
    const other = await stranger.storage
      .from("toko")
      .upload(`${DEMO_STORE_ID}/jahil.png`, png);
    expect(other.error).not.toBeNull();
  });
});
