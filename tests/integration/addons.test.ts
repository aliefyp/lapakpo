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

/** Add-on baru di toko tes, terpasang ke brownies. */
async function createAddon(name: string, price: number, attach = true) {
  const db = admin();
  const store = await getTestStore();
  const { data: addon, error } = await db
    .from("addons")
    .insert({ store_id: store.storeId, name, price })
    .select()
    .single();
  if (error) throw error;
  if (attach) {
    const { error: attachError } = await db
      .from("product_addons")
      .insert({ product_id: store.brownies, addon_id: addon.id });
    if (attachError) throw attachError;
  }
  return addon;
}

async function itemsOf(orderId: string) {
  const { data } = await admin()
    .from("order_items")
    .select("po_item_id, price, qty, addons")
    .eq("order_id", orderId)
    .order("qty");
  return data ?? [];
}

describe("add-on", () => {
  it("prices add-ons from the database and keeps lines with different add-ons apart", async () => {
    const db = admin();
    const mentai = await createAddon("Mentai", 5000);
    const keju = await createAddon("Ekstra keju", 3000);
    const { po, brownies } = await createPo(db, {}, null);
    const result = await createOrder(
      db,
      orderArgs({
        p_pre_order_id: po.id,
        p_items: [
          // Urutan add-on tidak berpengaruh: dua baris pertama digabung.
          { po_item_id: brownies.id, qty: 1, addon_ids: [keju.id, mentai.id] },
          { po_item_id: brownies.id, qty: 1, addon_ids: [mentai.id, keju.id] },
          { po_item_id: brownies.id, qty: 1 },
        ],
      }),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const items = await itemsOf(result.order_id);
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ qty: 1, price: 80000, addons: [] });
    expect(items[1].qty).toBe(2);
    expect(items[1].addons).toEqual([
      { id: keju.id, name: "Ekstra keju", price: 3000 },
      { id: mentai.id, name: "Mentai", price: 5000 },
    ]);

    const { data: order } = await db
      .from("orders")
      .select("subtotal")
      .eq("id", result.order_id)
      .single();
    // 2 × (80.000 + 8.000) + 80.000
    expect(order?.subtotal).toBe(256000);
  });

  it("counts the menu quota across lines with different add-ons", async () => {
    const db = admin();
    const mentai = await createAddon("Mentai kuota", 5000);
    const { po, brownies } = await createPo(db, {}, 3);
    const result = await createOrder(
      db,
      orderArgs({
        p_pre_order_id: po.id,
        p_items: [
          { po_item_id: brownies.id, qty: 2, addon_ids: [mentai.id] },
          { po_item_id: brownies.id, qty: 2 },
        ],
      }),
    );
    expect(result).toMatchObject({
      ok: false,
      error: "quota_exceeded",
      items: [{ po_item_id: brownies.id, remaining: 3 }],
    });
  });

  it("rejects inactive add-ons and add-ons not attached to the menu", async () => {
    const db = admin();
    const inactive = await createAddon("Saus habis", 2000);
    await db.from("addons").update({ is_active: false }).eq("id", inactive.id);
    const loose = await createAddon("Tidak terpasang", 2000, false);
    const { po, brownies, nastar } = await createPo(db, {}, null);

    for (const [poItem, addon] of [
      [brownies.id, inactive],
      [nastar.id, loose],
    ] as const) {
      const result = await createOrder(
        db,
        orderArgs({
          p_pre_order_id: po.id,
          p_items: [{ po_item_id: poItem, qty: 1, addon_ids: [addon.id] }],
        }),
      );
      expect(result).toMatchObject({
        ok: false,
        error: "addon_unavailable",
        items: [{ po_item_id: poItem, addon_name: addon.name }],
      });
    }

    const unknown = await createOrder(
      db,
      orderArgs({
        p_pre_order_id: po.id,
        p_items: [
          {
            po_item_id: brownies.id,
            qty: 1,
            addon_ids: [crypto.randomUUID()],
          },
        ],
      }),
    );
    expect(unknown).toMatchObject({ ok: false, error: "invalid_items" });
  });

  it("keeps the recorded add-on price when the owner edits an order", async () => {
    const db = admin();
    const mentai = await createAddon("Mentai lama", 5000);
    const store = await getTestStore();
    await db
      .from("product_addons")
      .insert({ product_id: store.nastar, addon_id: mentai.id });
    const { po, brownies, nastar } = await createPo(db, {}, null);
    const result = await createOrder(
      db,
      orderArgs({
        p_pre_order_id: po.id,
        p_items: [{ po_item_id: brownies.id, qty: 1, addon_ids: [mentai.id] }],
      }),
    );
    if (!result.ok) throw new Error(result.error);

    // Harga add-on naik dan add-on dinonaktifkan sesudah pesanan masuk.
    await db
      .from("addons")
      .update({ price: 9000, is_active: false })
      .eq("id", mentai.id);

    const owner = await signIn(DEMO_OWNER.email, DEMO_OWNER.password);
    const { error } = await owner.rpc("replace_order_items", {
      p_order_id: result.order_id,
      p_items: [{ po_item_id: brownies.id, qty: 3, addon_ids: [mentai.id] }],
    });
    expect(error).toBeNull();
    const [line] = await itemsOf(result.order_id);
    expect(line).toMatchObject({
      qty: 3,
      addons: [{ id: mentai.id, name: "Mentai lama", price: 5000 }],
    });

    // Add-on nonaktif tidak bisa ditambahkan ke baris yang belum memakainya.
    const blocked = await owner.rpc("replace_order_items", {
      p_order_id: result.order_id,
      p_items: [
        { po_item_id: brownies.id, qty: 3, addon_ids: [mentai.id] },
        { po_item_id: nastar.id, qty: 1, addon_ids: [mentai.id] },
      ],
    });
    expect(blocked.error?.message).toMatch(/add-on tidak tersedia/);
  });

  it("shows only active add-ons to the public", async () => {
    const active = await createAddon("Publik aktif", 1000);
    const hidden = await createAddon("Publik nonaktif", 1000);
    await admin()
      .from("addons")
      .update({ is_active: false })
      .eq("id", hidden.id);
    const { data } = await anon()
      .from("addons")
      .select("id")
      .in("id", [active.id, hidden.id]);
    expect(data?.map((a) => a.id)).toEqual([active.id]);
  });

  it("refuses to attach another store's add-on", async () => {
    const db = admin();
    const store = await getTestStore();
    const { data: other } = await db
      .from("addons")
      .select("id")
      .eq("store_id", "22222222-2222-2222-2222-222222222222")
      .limit(1)
      .single();
    const { error } = await db
      .from("product_addons")
      .insert({ product_id: store.brownies, addon_id: other!.id });
    expect(error?.message).toMatch(/bukan milik toko/);
  });
});
