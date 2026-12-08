import { describe, expect, it } from "vitest";
import {
  admin,
  anon,
  createOrder,
  createPo,
  DEMO_OWNER,
  orderArgs,
  signIn,
} from "./helpers";

// HPP per PO (migrasi 20261210000000).
describe("HPP per PO", () => {
  it("overrides the menu cost for that PO's orders and is owner-only", async () => {
    const db = admin();
    const { po, nastar } = await createPo(db);
    const owner = await signIn(DEMO_OWNER.email, DEMO_OWNER.password);
    await db
      .from("product_costs")
      .upsert({ product_id: nastar.product_id, hpp: 50000 });
    const placed = await createOrder(
      db,
      orderArgs({
        p_pre_order_id: po.id,
        p_items: [{ po_item_id: nastar.id, qty: 1 }],
      }),
    );
    if (!placed.ok) throw new Error(placed.error);
    const hppOf = async (orderId: string) =>
      (
        await db
          .from("order_items")
          .select("hpp")
          .eq("order_id", orderId)
          .single()
      ).data?.hpp;
    expect(await hppOf(placed.order_id)).toBe(50000);

    const { data: items } = await db
      .from("po_items")
      .select("product_id, price, quota, sort")
      .eq("pre_order_id", po.id);
    const save = async (hpp: number | null) => {
      const { error } = await owner.rpc("save_po_items", {
        p_pre_order_id: po.id,
        p_items: items!.map((i) =>
          i.product_id === nastar.product_id ? { ...i, hpp } : i,
        ),
      });
      expect(error).toBeNull();
    };

    // Diisi: pesanan yang sudah masuk ikut berubah, pesanan baru juga memakainya.
    await save(70000);
    expect(await hppOf(placed.order_id)).toBe(70000);
    const next = await createOrder(
      db,
      orderArgs({
        p_pre_order_id: po.id,
        p_items: [{ po_item_id: nastar.id, qty: 1 }],
      }),
    );
    if (!next.ok) throw new Error(next.error);
    expect(await hppOf(next.order_id)).toBe(70000);

    // Pemesan tidak bisa membaca modal.
    const { data: leaked } = await anon().from("po_item_costs").select("*");
    expect(leaked ?? []).toEqual([]);

    // Dikosongkan: kembali ke HPP menu.
    await save(null);
    expect(await hppOf(placed.order_id)).toBe(50000);
    await db.from("product_costs").delete().eq("product_id", nastar.product_id);
  });
});
