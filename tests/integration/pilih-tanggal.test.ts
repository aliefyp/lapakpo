import { describe, expect, it } from "vitest";
import { admin, createOrder, createPo, isoDate, orderArgs } from "./helpers";

// Pemesan memilih tanggal antar/ambil dari daftar tanggal PO (migrasi 20261207000000).
describe("delivery date choice", () => {
  it("keeps delivery_dates sorted and delivery_date as the first one", async () => {
    const db = admin();
    const { po } = await createPo(db, {
      delivery_dates: [isoDate(5), isoDate(3), isoDate(5)],
    });
    expect(po.delivery_dates).toEqual([isoDate(3), isoDate(5)]);
    expect(po.delivery_date).toBe(isoDate(3));

    // Jalur lama yang hanya mengirim delivery_date tetap menghasilkan PO satu tanggal.
    const { po: single } = await createPo(db, { delivery_date: isoDate(4) });
    expect(single.delivery_dates).toEqual([isoDate(4)]);
  });

  it("requires a listed, upcoming date when the PO has several", async () => {
    const db = admin();
    const { po, nastar } = await createPo(db, {
      delivery_dates: [isoDate(-1), isoDate(3), isoDate(4)],
    });
    const items = [{ po_item_id: nastar.id, qty: 1 }];
    const base = { p_pre_order_id: po.id, p_items: items };

    expect(await createOrder(db, orderArgs(base))).toEqual({
      ok: false,
      error: "date_required",
    });
    for (const date of [isoDate(-1), isoDate(6)])
      expect(
        await createOrder(db, orderArgs({ ...base, p_delivery_date: date })),
      ).toEqual({ ok: false, error: "date_unavailable" });

    const result = await createOrder(
      db,
      orderArgs({ ...base, p_delivery_date: isoDate(4) }),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { data: order } = await db
      .from("orders")
      .select("delivery_date")
      .eq("id", result.order_id)
      .single();
    expect(order?.delivery_date).toBe(isoDate(4));
  });

  it("ignores the chosen date for a single-date PO", async () => {
    const db = admin();
    const { po, nastar } = await createPo(db);
    const result = await createOrder(
      db,
      orderArgs({
        p_pre_order_id: po.id,
        p_items: [{ po_item_id: nastar.id, qty: 1 }],
        p_delivery_date: isoDate(9),
      }),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { data: order } = await db
      .from("orders")
      .select("delivery_date")
      .eq("id", result.order_id)
      .single();
    expect(order?.delivery_date).toBe(po.delivery_date);
  });

  it("counts the quota across all dates", async () => {
    const db = admin();
    const { po, brownies } = await createPo(
      db,
      { delivery_dates: [isoDate(3), isoDate(4)] },
      3,
    );
    const order = (date: string, qty: number) =>
      createOrder(
        db,
        orderArgs({
          p_pre_order_id: po.id,
          p_items: [{ po_item_id: brownies.id, qty }],
          p_delivery_date: date,
        }),
      );
    expect((await order(isoDate(3), 2)).ok).toBe(true);
    expect(await order(isoDate(4), 2)).toMatchObject({
      ok: false,
      error: "quota_exceeded",
    });
  });

  it("protects dates that live orders chose", async () => {
    const db = admin();
    const { po, nastar } = await createPo(db, {
      delivery_dates: [isoDate(3), isoDate(4)],
    });
    const result = await createOrder(
      db,
      orderArgs({
        p_pre_order_id: po.id,
        p_items: [{ po_item_id: nastar.id, qty: 1 }],
        p_delivery_date: isoDate(4),
      }),
    );
    if (!result.ok) throw new Error(result.error);

    // Menghapus tanggal yang dipilih pemesan ditolak, juga bila tinggal satu tanggal.
    for (const dates of [[isoDate(3), isoDate(5)], [isoDate(3)]]) {
      const drop = await db
        .from("pre_orders")
        .update({ delivery_dates: dates })
        .eq("id", po.id);
      expect(drop.error?.message).toContain("delivery_date_in_use");
    }

    // Owner memindahkan pesanan ke tanggal yang tidak ada di PO: ditolak.
    const move = await db
      .from("orders")
      .update({ delivery_date: isoDate(7) })
      .eq("id", result.order_id);
    expect(move.error?.message).toContain("delivery_date_unavailable");

    // Menambah tanggal dan menghapus tanggal yang tidak dipilih siapa pun boleh.
    const { error } = await db
      .from("pre_orders")
      .update({ delivery_dates: [isoDate(4), isoDate(5)] })
      .eq("id", po.id);
    expect(error).toBeNull();
  });

  it("moves orders of a single-date PO to its new first date", async () => {
    const db = admin();
    const { po, nastar } = await createPo(db);
    const result = await createOrder(
      db,
      orderArgs({
        p_pre_order_id: po.id,
        p_items: [{ po_item_id: nastar.id, qty: 1 }],
      }),
    );
    if (!result.ok) throw new Error(result.error);
    const { error } = await db
      .from("pre_orders")
      .update({ delivery_dates: [isoDate(6), isoDate(7)] })
      .eq("id", po.id);
    expect(error).toBeNull();
    const { data: order } = await db
      .from("orders")
      .select("delivery_date")
      .eq("id", result.order_id)
      .single();
    expect(order?.delivery_date).toBe(isoDate(6));
  });
});
