import { describe, expect, it } from "vitest";
import {
  DEMO_OWNER,
  DEMO_STORE_ID,
  admin,
  anon,
  createOrder,
  createPo,
  getTestStore,
  isoDate,
  orderArgs,
  signIn,
} from "./helpers";

describe("create_order", () => {
  it("creates an order with server-side prices and a subtotal", async () => {
    const db = admin();
    const { po, brownies, nastar } = await createPo(db);
    const result = await createOrder(
      db,
      orderArgs({
        p_pre_order_id: po.id,
        p_items: [
          { po_item_id: brownies.id, qty: 2 },
          { po_item_id: nastar.id, qty: 1 },
        ],
      }),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.code).toMatch(/^[2-9A-HJKMNP-Z]{5}$/);

    const { data: order } = await db
      .from("orders")
      .select("*")
      .eq("id", result.order_id)
      .single();
    expect(order).toMatchObject({
      subtotal: 260000,
      total: 260000,
      status: "baru",
      source: "link",
    });
  });

  it("merges duplicate lines for the same menu", async () => {
    const db = admin();
    const { po, brownies } = await createPo(db, {}, 3);
    const result = await createOrder(
      db,
      orderArgs({
        p_pre_order_id: po.id,
        p_items: [
          { po_item_id: brownies.id, qty: 2 },
          { po_item_id: brownies.id, qty: 2 },
        ],
      }),
    );
    expect(result).toMatchObject({ ok: false, error: "quota_exceeded" });
  });

  it("rejects a closed or expired PO", async () => {
    const db = admin();
    const expired = await createPo(db, {
      closes_at: new Date(Date.now() - 1000).toISOString(),
    });
    const closed = await createPo(db, { status: "closed" });
    for (const { po, nastar } of [expired, closed]) {
      const result = await createOrder(
        db,
        orderArgs({
          p_pre_order_id: po.id,
          p_items: [{ po_item_id: nastar.id, qty: 1 }],
        }),
      );
      expect(result).toEqual({ ok: false, error: "po_closed" });
    }
  });

  it("hides draft POs", async () => {
    const db = admin();
    const { po, nastar } = await createPo(db, { status: "draft" });
    const result = await createOrder(
      db,
      orderArgs({
        p_pre_order_id: po.id,
        p_items: [{ po_item_id: nastar.id, qty: 1 }],
      }),
    );
    expect(result).toEqual({ ok: false, error: "po_not_found" });
  });

  it("validates dates for fixed and range POs", async () => {
    const db = admin();
    const fixed = await createPo(db);
    const range = await createPo(db, {
      date_mode: "range",
      fixed_date: null,
      range_start: isoDate(0),
      range_end: isoDate(10),
      min_lead_days: 2,
      blocked_dates: [isoDate(5)],
    });

    const attempt = (po: typeof fixed, date: string) =>
      createOrder(
        db,
        orderArgs({
          p_pre_order_id: po.po.id,
          p_delivery_date: date,
          p_items: [{ po_item_id: po.nastar.id, qty: 1 }],
        }),
      );

    expect(await attempt(fixed, isoDate(4))).toEqual({
      ok: false,
      error: "invalid_date",
    });
    expect((await attempt(fixed, isoDate(3))).ok).toBe(true);

    expect(await attempt(range, isoDate(1))).toEqual({
      ok: false,
      error: "invalid_date",
    }); // < H-2
    expect(await attempt(range, isoDate(5))).toEqual({
      ok: false,
      error: "invalid_date",
    }); // ditutup
    expect(await attempt(range, isoDate(11))).toEqual({
      ok: false,
      error: "invalid_date",
    }); // di luar rentang
    expect((await attempt(range, isoDate(2))).ok).toBe(true);
  });

  it("checks fulfillment options and delivery address", async () => {
    const db = admin();
    const { po, nastar } = await createPo(db, { allow_pickup: false });
    const items = [{ po_item_id: nastar.id, qty: 1 }];

    expect(
      await createOrder(
        db,
        orderArgs({ p_pre_order_id: po.id, p_items: items }),
      ),
    ).toEqual({
      ok: false,
      error: "fulfillment_not_allowed",
    });
    expect(
      await createOrder(
        db,
        orderArgs({
          p_pre_order_id: po.id,
          p_items: items,
          p_fulfillment: "delivery",
          p_address: "  ",
        }),
      ),
    ).toEqual({ ok: false, error: "address_required" });
    const ok = await createOrder(
      db,
      orderArgs({
        p_pre_order_id: po.id,
        p_items: items,
        p_fulfillment: "delivery",
        p_address: "Jl. Mawar 2",
      }),
    );
    expect(ok.ok).toBe(true);
  });

  it("rejects items from another PO, empty carts and bad quantities", async () => {
    const db = admin();
    const a = await createPo(db);
    const b = await createPo(db);
    const bad = [
      [{ po_item_id: b.nastar.id, qty: 1 }],
      [],
      [{ po_item_id: a.nastar.id, qty: 0 }],
      [{ po_item_id: "not-a-uuid", qty: 1 }],
    ];
    for (const items of bad) {
      expect(
        await createOrder(
          db,
          orderArgs({ p_pre_order_id: a.po.id, p_items: items }),
        ),
      ).toEqual({
        ok: false,
        error: "invalid_items",
      });
    }
  });

  it("reports remaining quota per menu and ignores cancelled orders", async () => {
    const db = admin();
    const { po, brownies } = await createPo(db, {}, 5);
    const first = await createOrder(
      db,
      orderArgs({
        p_pre_order_id: po.id,
        p_items: [{ po_item_id: brownies.id, qty: 4 }],
      }),
    );
    expect(first.ok).toBe(true);

    const tooMany = await createOrder(
      db,
      orderArgs({
        p_pre_order_id: po.id,
        p_items: [{ po_item_id: brownies.id, qty: 2 }],
      }),
    );
    expect(tooMany).toEqual({
      ok: false,
      error: "quota_exceeded",
      items: [
        {
          po_item_id: brownies.id,
          product_name: "Brownies Panggang",
          remaining: 1,
        },
      ],
    });

    if (!first.ok) return;
    await db
      .from("orders")
      .update({ status: "batal" })
      .eq("id", first.order_id);
    const afterCancel = await createOrder(
      db,
      orderArgs({
        p_pre_order_id: po.id,
        p_items: [{ po_item_id: brownies.id, qty: 5 }],
      }),
    );
    expect(afterCancel.ok).toBe(true);
  });

  it("never oversells the last unit under concurrent orders", async () => {
    const db = admin();
    const { po, brownies } = await createPo(db, {}, 1);
    const results = await Promise.all(
      Array.from({ length: 6 }, () =>
        createOrder(
          admin(),
          orderArgs({
            p_pre_order_id: po.id,
            p_items: [{ po_item_id: brownies.id, qty: 1 }],
          }),
        ),
      ),
    );
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(
      results.filter((r) => !r.ok && r.error === "quota_exceeded"),
    ).toHaveLength(5);
  });

  it("is idempotent for the same checkout key", async () => {
    const db = admin();
    const { po, nastar } = await createPo(db);
    const args = orderArgs({
      p_pre_order_id: po.id,
      p_items: [{ po_item_id: nastar.id, qty: 1 }],
    });
    const [a, b] = await Promise.all([
      createOrder(admin(), args),
      createOrder(admin(), args),
    ]);
    expect(a.ok && b.ok).toBe(true);
    if (!a.ok || !b.ok) return;
    expect(b.order_id).toBe(a.order_id);
    const { count } = await db
      .from("orders")
      .select("*", { count: "exact", head: true })
      .eq("idempotency_key", args.p_idempotency_key!);
    expect(count).toBe(1);
  });
});

describe("row level security", () => {
  it("lets the public read the storefront but not drafts or orders", async () => {
    const db = admin();
    const draft = await createPo(db, { status: "draft" });
    const open = await createPo(db);
    await createOrder(
      db,
      orderArgs({
        p_pre_order_id: open.po.id,
        p_items: [{ po_item_id: open.nastar.id, qty: 1 }],
      }),
    );

    const pub = anon();
    const { data: store } = await pub
      .from("stores")
      .select("slug")
      .eq("id", DEMO_STORE_ID)
      .single();
    expect(store?.slug).toBe("dapur-demo");

    const { data: pos } = await pub
      .from("pre_orders")
      .select("id")
      .in("id", [draft.po.id, open.po.id]);
    expect(pos?.map((p) => p.id)).toEqual([open.po.id]);

    const { data: draftItems } = await pub
      .from("po_items")
      .select("id")
      .eq("pre_order_id", draft.po.id);
    expect(draftItems).toEqual([]);

    const { data: orders } = await pub.from("orders").select("id");
    expect(orders).toEqual([]);

    const { storeId } = await getTestStore();
    const { error: insertError } = await pub.from("orders").insert({
      store_id: storeId,
      pre_order_id: open.po.id,
      customer_name: "x",
      customer_wa: "6281111111111",
      fulfillment: "pickup",
      delivery_date: isoDate(3),
    });
    expect(insertError).not.toBeNull();

    const { error: rpcError } = await pub.rpc(
      "create_order",
      orderArgs({
        p_pre_order_id: open.po.id,
        p_items: [{ po_item_id: open.nastar.id, qty: 1 }],
      }),
    );
    expect(rpcError).not.toBeNull();
  });

  it("lets owners manage only their own store's orders", async () => {
    const db = admin();
    const { po, brownies, nastar } = await createPo(db);
    const created = await createOrder(
      db,
      orderArgs({
        p_pre_order_id: po.id,
        p_items: [{ po_item_id: nastar.id, qty: 1 }],
      }),
    );
    if (!created.ok) throw new Error("order not created");

    const owner = await signIn(DEMO_OWNER.email, DEMO_OWNER.password);
    const { data: seen } = await owner
      .from("orders")
      .select("id")
      .eq("id", created.order_id);
    expect(seen).toHaveLength(1);

    // Owner menambah item dan ongkir; total dihitung ulang.
    await owner.from("order_items").insert({
      order_id: created.order_id,
      po_item_id: brownies.id,
      product_name: "Brownies Panggang",
      price: 80000,
      qty: 1,
    });
    await owner
      .from("orders")
      .update({ shipping_fee: 10000, discount: 5000 })
      .eq("id", created.order_id);
    const { data: order } = await owner
      .from("orders")
      .select("subtotal, total")
      .eq("id", created.order_id)
      .single();
    expect(order).toEqual({ subtotal: 180000, total: 185000 });

    // Manual order: owner may insert directly, code is generated.
    const { storeId } = await getTestStore();
    const { data: manual, error: manualError } = await owner
      .from("orders")
      .insert({
        store_id: storeId,
        pre_order_id: po.id,
        customer_name: "Bu Ani",
        customer_wa: "6282222222222",
        fulfillment: "pickup",
        delivery_date: isoDate(3),
        source: "manual",
      })
      .select("code")
      .single();
    expect(manualError).toBeNull();
    expect(manual?.code).toHaveLength(5);

    // A different owner sees nothing.
    const email = `lain-${crypto.randomUUID()}@demo.larisin.id`;
    await db.auth.admin.createUser({
      email,
      password: "rahasia123",
      email_confirm: true,
    });
    const stranger = await signIn(email, "rahasia123");
    const { data: hidden } = await stranger
      .from("orders")
      .select("id")
      .eq("id", created.order_id);
    expect(hidden).toEqual([]);
    const { data: updated } = await stranger
      .from("stores")
      .update({ name: "Dibajak" })
      .eq("id", DEMO_STORE_ID)
      .select();
    expect(updated).toEqual([]);
  });

  it("keeps orders consistent with their PO and store", async () => {
    const db = admin();
    const a = await createPo(db);
    const b = await createPo(db);
    const created = await createOrder(
      db,
      orderArgs({
        p_pre_order_id: a.po.id,
        p_items: [{ po_item_id: a.nastar.id, qty: 1 }],
      }),
    );
    if (!created.ok) throw new Error("order not created");

    const { error: foreignItem } = await db.from("order_items").insert({
      order_id: created.order_id,
      po_item_id: b.nastar.id,
      product_name: "x",
      price: 1,
      qty: 1,
    });
    expect(foreignItem?.code).toBe("23514");

    const { error: wrongStore } = await db.from("orders").insert({
      store_id: DEMO_STORE_ID,
      pre_order_id: a.po.id,
      customer_name: "x",
      customer_wa: "6281111111111",
      fulfillment: "pickup",
      delivery_date: isoDate(3),
    });
    expect(wrongStore?.code).toBe("23503");

    const { error: foreignProduct } = await db.from("po_items").insert({
      pre_order_id: a.po.id,
      product_id: "33333333-0000-0000-0000-000000000003",
      price: 1,
    });
    expect(foreignProduct?.code).toBe("23514");
  });
});
