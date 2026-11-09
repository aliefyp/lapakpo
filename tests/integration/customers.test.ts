import { afterAll, beforeAll, describe, expect, it } from "vitest";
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
  type Db,
} from "./helpers";

/** Nomor acak per tes supaya pelanggan antar tes tidak saling mengenai. */
const newWa = () =>
  `62813${String(Math.floor(Math.random() * 1e7)).padStart(7, "0")}`;

let poId: string;
let itemId: string;
let storeId: string;
let owner: Db;

/** Pesanan dari link toko: server memanggil `create_order` dengan kunci layanan. */
async function linkOrder(
  wa: string,
  overrides: Partial<Parameters<typeof orderArgs>[0]> = {},
) {
  const result = await createOrder(
    admin(),
    orderArgs({
      p_pre_order_id: poId,
      p_items: [{ po_item_id: itemId, qty: 1 }],
      p_customer_wa: wa,
      ...overrides,
    }),
  );
  if (!result.ok) throw new Error(result.error);
  return result;
}

async function customerOf(wa: string) {
  const { data, error } = await admin()
    .from("customer_summaries")
    .select("*")
    .eq("store_id", storeId)
    .eq("wa", wa);
  if (error) throw error;
  return data ?? [];
}

beforeAll(async () => {
  const { po, nastar } = await createPo(admin(), {}, null);
  poId = po.id;
  itemId = nastar.id;
  storeId = (await getTestStore()).storeId;
  owner = await signIn(DEMO_OWNER.email, DEMO_OWNER.password);
});

describe("pelanggan dari pesanan", () => {
  it("creates a customer from the first order", async () => {
    const wa = newWa();
    await linkOrder(wa, {
      p_customer_name: "Bu Rina",
      p_fulfillment: "delivery",
      p_address: "Jl. Mawar 2",
      p_address_note: "Pagar hijau",
    });
    const rows = await customerOf(wa);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      name: "Bu Rina",
      fulfillment: "delivery",
      address: "Jl. Mawar 2",
      address_note: "Pagar hijau",
      notes: null,
      order_count: 1,
    });
  });

  it("does not create a second customer for the same number and counts every order", async () => {
    const wa = newWa();
    await linkOrder(wa, { p_customer_name: "Pak Budi" });
    await linkOrder(wa, { p_customer_name: "Pak Budi" });
    const rows = await customerOf(wa);
    expect(rows).toHaveLength(1);
    expect(rows[0].order_count).toBe(2);
    expect(rows[0].last_order_at).not.toBeNull();
  });

  it("keeps the same number in two stores apart", async () => {
    const wa = newWa();
    await linkOrder(wa);
    const db = admin();
    const { data: other } = await db
      .from("stores")
      .insert({
        owner_id: (await owner.auth.getUser()).data.user!.id,
        slug: `tes-${crypto.randomUUID().slice(0, 8)}`,
        name: "Toko Lain",
        wa_number: "6281200000001",
      })
      .select("id")
      .single();
    await db.from("customers").insert({
      store_id: other!.id,
      wa,
      name: "Di toko lain",
    });
    expect(await customerOf(wa)).toHaveLength(1);
    const { count } = await db
      .from("customers")
      .select("id", { count: "exact", head: true })
      .eq("wa", wa);
    expect(count).toBe(2);
    await db.from("stores").delete().eq("id", other!.id);
  });

  it("follows the latest order for the delivery method", async () => {
    const wa = newWa();
    await linkOrder(wa, { p_fulfillment: "pickup" });
    expect((await customerOf(wa))[0].fulfillment).toBe("pickup");
    await linkOrder(wa, { p_fulfillment: "delivery", p_address: "Jl. Baru 1" });
    expect((await customerOf(wa))[0].fulfillment).toBe("delivery");
    await linkOrder(wa, { p_fulfillment: "pickup" });
    expect((await customerOf(wa))[0].fulfillment).toBe("pickup");
  });

  it("fills a blank address from a later order but never overwrites one", async () => {
    const wa = newWa();
    await linkOrder(wa, { p_fulfillment: "pickup" });
    expect((await customerOf(wa))[0].address).toBeNull();
    await linkOrder(wa, {
      p_fulfillment: "delivery",
      p_address: "Alamat Satu",
    });
    expect((await customerOf(wa))[0].address).toBe("Alamat Satu");
    await linkOrder(wa, { p_fulfillment: "delivery", p_address: "Alamat Dua" });
    expect((await customerOf(wa))[0].address).toBe("Alamat Satu");
  });

  it("also covers orders the owner records by hand", async () => {
    const wa = newWa();
    const { data, error } = await owner.rpc("create_manual_order", {
      p_order: {
        store_id: storeId,
        pre_order_id: poId,
        customer_name: "Bu Ani",
        customer_wa: wa,
        fulfillment: "pickup",
        delivery_date: isoDate(3),
      },
      p_items: [{ po_item_id: itemId, qty: 1 }],
    });
    expect(error).toBeNull();
    expect(data).toBeTruthy();
    const rows = await customerOf(wa);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ name: "Bu Ani", order_count: 1 });
  });

  it("does not count cancelled orders", async () => {
    const wa = newWa();
    const first = await linkOrder(wa);
    await linkOrder(wa);
    await admin()
      .from("orders")
      .update({ status: "batal" })
      .eq("id", first.order_id);
    expect((await customerOf(wa))[0].order_count).toBe(1);

    const only = newWa();
    const cancelled = await linkOrder(only);
    await admin()
      .from("orders")
      .update({ status: "batal" })
      .eq("id", cancelled.order_id);
    const rows = await customerOf(only);
    expect(rows).toHaveLength(1);
    expect(rows[0].order_count).toBe(0);
    expect(rows[0].last_order_at).toBeNull();
  });
});

describe("hasil edit owner", () => {
  it("survives later orders and does not change old orders", async () => {
    const wa = newWa();
    const first = await linkOrder(wa, {
      p_customer_name: "Rna",
      p_fulfillment: "delivery",
      p_address: "Alamat Lama",
    });
    const { data: customer } = await owner
      .from("customers")
      .select("id")
      .eq("store_id", storeId)
      .eq("wa", wa)
      .single();
    const { data: updated, error } = await owner
      .from("customers")
      .update({ name: "Rina", address: "Alamat Baru", notes: "Alergi kacang" })
      .eq("id", customer!.id)
      .select("id");
    expect(error).toBeNull();
    expect(updated).toHaveLength(1);

    await linkOrder(wa, {
      p_customer_name: "Rna",
      p_fulfillment: "delivery",
      p_address: "Alamat Lama",
    });
    expect((await customerOf(wa))[0]).toMatchObject({
      name: "Rina",
      address: "Alamat Baru",
      notes: "Alergi kacang",
      order_count: 2,
    });
    const { data: oldOrder } = await admin()
      .from("orders")
      .select("customer_name, address")
      .eq("id", first.order_id)
      .single();
    expect(oldOrder).toEqual({ customer_name: "Rna", address: "Alamat Lama" });
  });

  it("can be deleted without touching orders, and the number becomes a new customer again", async () => {
    const wa = newWa();
    const order = await linkOrder(wa, { p_customer_name: "Sementara" });
    const [row] = await customerOf(wa);
    const { error } = await owner.from("customers").delete().eq("id", row.id!);
    expect(error).toBeNull();
    expect(await customerOf(wa)).toHaveLength(0);
    const { data: kept } = await admin()
      .from("orders")
      .select("id")
      .eq("id", order.order_id);
    expect(kept).toHaveLength(1);

    await linkOrder(wa, { p_customer_name: "Kembali" });
    const again = await customerOf(wa);
    expect(again).toHaveLength(1);
    expect(again[0]).toMatchObject({ name: "Kembali", order_count: 2 });
  });

  it("rejects a malformed number", async () => {
    const { error } = await admin()
      .from("customers")
      .insert({ store_id: storeId, wa: "0812", name: "Salah" });
    expect(error).not.toBeNull();
  });
});

describe("akses", () => {
  const email = `owner2-${crypto.randomUUID().slice(0, 8)}@contoh.id`;
  let otherUserId: string;
  let other: Db;

  beforeAll(async () => {
    const { data } = await admin().auth.admin.createUser({
      email,
      password: "sementara1",
      email_confirm: true,
    });
    otherUserId = data.user!.id;
    other = await signIn(email, "sementara1");
  });

  afterAll(async () => {
    await admin().auth.admin.deleteUser(otherUserId);
  });

  it("shows customers only to the owner of that store", async () => {
    const wa = newWa();
    await linkOrder(wa, { p_customer_name: "Rahasia" });

    const mine = await owner
      .from("customer_summaries")
      .select("id")
      .eq("wa", wa);
    expect(mine.data).toHaveLength(1);

    const theirs = await other
      .from("customer_summaries")
      .select("id")
      .eq("wa", wa);
    expect(theirs.data ?? []).toHaveLength(0);
    const theirsTable = await other.from("customers").select("id").eq("wa", wa);
    expect(theirsTable.data ?? []).toHaveLength(0);
  });

  it("does not let another owner edit or delete the customer", async () => {
    const wa = newWa();
    await linkOrder(wa, { p_customer_name: "Milik Toko Tes" });
    const [row] = await customerOf(wa);

    const edit = await other
      .from("customers")
      .update({ name: "Dibajak" })
      .eq("id", row.id!)
      .select("id");
    expect(edit.data ?? []).toHaveLength(0);
    const remove = await other
      .from("customers")
      .delete()
      .eq("id", row.id!)
      .select("id");
    expect(remove.data ?? []).toHaveLength(0);
    expect((await customerOf(wa))[0].name).toBe("Milik Toko Tes");
  });

  it("is closed to visitors without an account", async () => {
    const wa = newWa();
    await linkOrder(wa);
    const results = [
      await anon().from("customers").select("id").eq("wa", wa),
      await anon().from("customer_summaries").select("id").eq("wa", wa),
    ];
    for (const { data, error } of results)
      expect(error !== null || (data ?? []).length === 0).toBe(true);
  });
});
