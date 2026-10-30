import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  DEMO_OWNER,
  DEMO_OWNER_ID,
  admin,
  anon,
  getTestStore,
  signIn,
  type Db,
} from "./helpers";

const endpoint = () => `https://push.example/${crypto.randomUUID()}`;
const keys = { p256dh: "BKey_-123", auth: "auth_-123" };

describe("langganan push", () => {
  let storeId: string;
  let owner: Db;
  let stranger: Db;
  let strangerId: string;
  const created: string[] = [];

  beforeAll(async () => {
    storeId = (await getTestStore()).storeId;
    owner = await signIn(DEMO_OWNER.email, DEMO_OWNER.password);
    const email = `asing-${crypto.randomUUID().slice(0, 8)}@contoh.id`;
    const { data } = await admin().auth.admin.createUser({
      email,
      password: "sementara1",
      email_confirm: true,
    });
    strangerId = data.user!.id;
    stranger = await signIn(email, "sementara1");
  });

  afterAll(async () => {
    await admin().from("push_subscriptions").delete().eq("store_id", storeId);
    await admin().auth.admin.deleteUser(strangerId);
  });

  async function subscribe(db: Db, overrides = {}) {
    const row = {
      store_id: storeId,
      user_id: DEMO_OWNER_ID,
      endpoint: endpoint(),
      ...keys,
      device_label: "Chrome di Android",
      ...overrides,
    };
    const result = await db
      .from("push_subscriptions")
      .insert(row)
      .select()
      .single();
    if (result.data) created.push(result.data.id);
    return result;
  }

  it("lets the store owner add, read and delete a device", async () => {
    const { data, error } = await subscribe(owner);
    expect(error).toBeNull();
    const { data: list } = await owner
      .from("push_subscriptions")
      .select("id")
      .eq("store_id", storeId);
    expect(list?.map((r) => r.id)).toContain(data!.id);
    const { error: deleteError } = await owner
      .from("push_subscriptions")
      .delete()
      .eq("id", data!.id);
    expect(deleteError).toBeNull();
    const { data: after } = await admin()
      .from("push_subscriptions")
      .select("id")
      .eq("id", data!.id);
    expect(after).toEqual([]);
  });

  it("hides devices from other owners and the public", async () => {
    const { data } = await subscribe(owner);
    for (const db of [stranger, anon()]) {
      const { data: seen } = await db
        .from("push_subscriptions")
        .select("id")
        .eq("id", data!.id);
      expect(seen).toEqual([]);
    }
    // Menghapus milik toko lain tidak berdampak.
    await stranger.from("push_subscriptions").delete().eq("id", data!.id);
    const { data: still } = await admin()
      .from("push_subscriptions")
      .select("id")
      .eq("id", data!.id);
    expect(still).toHaveLength(1);
  });

  it("refuses inserts into a store the user does not own", async () => {
    const { error } = await subscribe(stranger, { user_id: strangerId });
    expect(error).not.toBeNull();
    const { error: publicError } = await subscribe(anon());
    expect(publicError).not.toBeNull();
  });

  it("refuses a subscription recorded under another user", async () => {
    const { error } = await subscribe(owner, { user_id: strangerId });
    expect(error).not.toBeNull();
  });

  it("keeps endpoints unique and https only", async () => {
    const url = endpoint();
    expect((await subscribe(owner, { endpoint: url })).error).toBeNull();
    expect((await subscribe(owner, { endpoint: url })).error?.code).toBe(
      "23505",
    );
    expect(
      (await subscribe(owner, { endpoint: "http://push.example/x" })).error,
    ).not.toBeNull();
  });

  it("allows at most 10 devices per store", async () => {
    await admin().from("push_subscriptions").delete().eq("store_id", storeId);
    for (let i = 0; i < 10; i++)
      expect((await subscribe(owner)).error).toBeNull();
    const { error } = await subscribe(owner);
    expect(error?.message).toMatch(/terlalu banyak perangkat/);
  });
});
