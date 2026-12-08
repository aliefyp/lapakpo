import { describe, expect, it } from "vitest";
import {
  admin,
  createOrder,
  createPo,
  DEMO_OWNER,
  getTestStore,
  orderArgs,
  signIn,
} from "./helpers";

// Titik lokasi alamat (migrasi 20261208000000).
const POINT = { lat: -6.175392, lng: 106.827153 };

function uniqueWa() {
  return `62813${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`;
}

describe("address point", () => {
  it("stores the point of a delivery order and its new customer", async () => {
    const db = admin();
    const { po, nastar } = await createPo(db);
    const wa = uniqueWa();
    const result = await createOrder(
      db,
      orderArgs({
        p_pre_order_id: po.id,
        p_items: [{ po_item_id: nastar.id, qty: 1 }],
        p_customer_wa: wa,
        p_fulfillment: "delivery",
        p_address: "Jl. Medan Merdeka",
        p_address_lat: POINT.lat,
        p_address_lng: POINT.lng,
      }),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { data: order } = await db
      .from("orders")
      .select("address_lat, address_lng")
      .eq("id", result.order_id)
      .single();
    expect(order).toEqual({ address_lat: POINT.lat, address_lng: POINT.lng });
    const { data: customer } = await db
      .from("customers")
      .select("address_lat, address_lng")
      .eq("store_id", po.store_id)
      .eq("wa", wa)
      .single();
    expect(customer).toEqual({
      address_lat: POINT.lat,
      address_lng: POINT.lng,
    });
  });

  it("drops the point for pickup and rejects a partial or invalid one", async () => {
    const db = admin();
    const { po, nastar } = await createPo(db);
    const base = {
      p_pre_order_id: po.id,
      p_items: [{ po_item_id: nastar.id, qty: 1 }],
    };
    const pickup = await createOrder(
      db,
      orderArgs({
        ...base,
        p_address_lat: POINT.lat,
        p_address_lng: POINT.lng,
      }),
    );
    expect(pickup.ok).toBe(true);
    if (!pickup.ok) return;
    const { data: order } = await db
      .from("orders")
      .select("address_lat, address_lng")
      .eq("id", pickup.order_id)
      .single();
    expect(order).toEqual({ address_lat: null, address_lng: null });

    const delivery = {
      ...base,
      p_fulfillment: "delivery" as const,
      p_address: "Jl. Mawar 1",
    };
    for (const point of [
      { p_address_lat: POINT.lat },
      { p_address_lat: 95, p_address_lng: POINT.lng },
    ])
      expect(
        await createOrder(db, orderArgs({ ...delivery, ...point })),
      ).toEqual({ ok: false, error: "invalid_point" });
  });

  it("fills a customer's missing point only for the same address", async () => {
    const db = admin();
    const { po, nastar } = await createPo(db);
    const wa = uniqueWa();
    const order = (address: string, lat?: number, lng?: number) =>
      createOrder(
        db,
        orderArgs({
          p_pre_order_id: po.id,
          p_items: [{ po_item_id: nastar.id, qty: 1 }],
          p_customer_wa: wa,
          p_fulfillment: "delivery",
          p_address: address,
          p_address_lat: lat,
          p_address_lng: lng,
        }),
      );
    const customer = async () =>
      (
        await db
          .from("customers")
          .select("address, address_lat, address_lng")
          .eq("store_id", po.store_id)
          .eq("wa", wa)
          .single()
      ).data;

    expect((await order("Jl. Mawar 1")).ok).toBe(true);
    expect(await customer()).toEqual({
      address: "Jl. Mawar 1",
      address_lat: null,
      address_lng: null,
    });
    // Alamat lain: titiknya bukan untuk alamat pelanggan yang tersimpan.
    expect((await order("Kantor", 1, 2)).ok).toBe(true);
    expect((await customer())?.address_lat).toBeNull();
    // Alamat yang sama: titiknya melengkapi.
    expect((await order("Jl. Mawar 1", POINT.lat, POINT.lng)).ok).toBe(true);
    expect(await customer()).toEqual({
      address: "Jl. Mawar 1",
      address_lat: POINT.lat,
      address_lng: POINT.lng,
    });
    // Titik yang sudah ada tidak ditimpa pesanan berikutnya.
    expect((await order("Jl. Mawar 1", 3, 4)).ok).toBe(true);
    expect((await customer())?.address_lat).toBe(POINT.lat);
  });

  it("keeps the point of a manual delivery order", async () => {
    const { po, brownies } = await createPo(admin());
    const { storeId } = await getTestStore();
    const owner = await signIn(DEMO_OWNER.email, DEMO_OWNER.password);
    const { data, error } = await owner.rpc("create_manual_order", {
      p_order: {
        store_id: storeId,
        pre_order_id: po.id,
        customer_name: "Bu Titik",
        customer_wa: uniqueWa(),
        fulfillment: "delivery",
        address: "Jl. Kenanga 2",
        address_lat: POINT.lat,
        address_lng: POINT.lng,
      },
      p_items: [{ po_item_id: brownies.id, qty: 1 }],
    });
    expect(error).toBeNull();
    const { data: saved } = await owner
      .from("orders")
      .select("address_lat, address_lng")
      .eq("id", (data as { order_id: string }).order_id)
      .single();
    expect(saved).toEqual({ address_lat: POINT.lat, address_lng: POINT.lng });
  });

  it("rejects a half-filled point on a store", async () => {
    const { storeId } = await getTestStore();
    const { error } = await admin()
      .from("stores")
      .update({ pickup_lat: POINT.lat, pickup_lng: null })
      .eq("id", storeId);
    expect(error?.code).toBe("23514");
  });
});
