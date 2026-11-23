import { describe, expect, it } from "vitest";
import {
  DEMO_OWNER,
  admin,
  anon,
  createOrder,
  createPo,
  getTestStore,
  orderArgs,
  signIn,
} from "./helpers";

async function setProductHpp(productId: string, hpp: number) {
  const { error } = await admin()
    .from("product_costs")
    .upsert({ product_id: productId, hpp });
  if (error) throw error;
}

async function linesOf(orderId: string) {
  const { data } = await admin()
    .from("order_items")
    .select("po_item_id, qty, hpp, addons")
    .eq("order_id", orderId)
    .order("qty");
  return data ?? [];
}

describe("modal per porsi (HPP)", () => {
  it("copies menu and add-on HPP onto order lines from the storefront", async () => {
    const db = admin();
    const store = await getTestStore();
    const { data: keju, error } = await db
      .from("addons")
      .insert({ store_id: store.storeId, name: "Keju HPP", price: 5000 })
      .select()
      .single();
    if (error) throw error;
    await db
      .from("product_addons")
      .insert({ product_id: store.nastar, addon_id: keju.id });
    await db.from("addon_costs").insert({ addon_id: keju.id, hpp: 2000 });
    await setProductHpp(store.nastar, 60000);

    const { po, nastar, brownies } = await createPo(db, {}, null);
    const result = await createOrder(
      db,
      orderArgs({
        p_pre_order_id: po.id,
        p_items: [
          { po_item_id: nastar.id, qty: 2, addon_ids: [keju.id] },
          // Brownies tanpa HPP: salinannya kosong, bukan 0.
          { po_item_id: brownies.id, qty: 1 },
        ],
      }),
    );
    if (!result.ok) throw new Error(result.error);

    const [plain, withAddon] = await linesOf(result.order_id);
    expect(plain).toMatchObject({ po_item_id: brownies.id, hpp: null });
    expect(withAddon).toMatchObject({
      po_item_id: nastar.id,
      hpp: 60000,
      addons: [{ id: keju.id, name: "Keju HPP", price: 5000, hpp: 2000 }],
    });
  });

  it("keeps the recorded HPP when the owner edits the order after HPP changes", async () => {
    const db = admin();
    const store = await getTestStore();
    await setProductHpp(store.nastar, 50000);
    const { po, nastar, brownies } = await createPo(db, {}, null);
    const result = await createOrder(
      db,
      orderArgs({
        p_pre_order_id: po.id,
        p_items: [{ po_item_id: nastar.id, qty: 1 }],
      }),
    );
    if (!result.ok) throw new Error(result.error);

    // Harga bahan naik sesudah pesanan masuk; brownies baru diberi HPP.
    await setProductHpp(store.nastar, 70000);
    await setProductHpp(store.brownies, 30000);

    const owner = await signIn(DEMO_OWNER.email, DEMO_OWNER.password);
    const { error } = await owner.rpc("replace_order_items", {
      p_order_id: result.order_id,
      p_items: [
        { po_item_id: nastar.id, qty: 3 },
        { po_item_id: brownies.id, qty: 2 },
      ],
    });
    expect(error).toBeNull();
    const lines = await linesOf(result.order_id);
    expect(lines.find((l) => l.po_item_id === nastar.id)?.hpp).toBe(50000);
    expect(lines.find((l) => l.po_item_id === brownies.id)?.hpp).toBe(30000);
  });

  it("hides HPP from the public and lets the owner manage it", async () => {
    const store = await getTestStore();
    await setProductHpp(store.brownies, 30000);

    const { data: seen } = await anon()
      .from("product_costs")
      .select("hpp")
      .eq("product_id", store.brownies);
    expect(seen).toEqual([]);
    const { error: insertError } = await anon()
      .from("product_costs")
      .upsert({ product_id: store.brownies, hpp: 1 });
    expect(insertError).not.toBeNull();

    const owner = await signIn(DEMO_OWNER.email, DEMO_OWNER.password);
    const { error } = await owner
      .from("product_costs")
      .upsert({ product_id: store.brownies, hpp: 32000 });
    expect(error).toBeNull();
    const { data: mine } = await owner
      .from("product_costs")
      .select("hpp")
      .eq("product_id", store.brownies)
      .single();
    expect(mine?.hpp).toBe(32000);
  });
});
