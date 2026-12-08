import { afterEach, describe, expect, it } from "vitest";
import {
  DEMO_OWNER,
  admin,
  createPo,
  getTestStore,
  isoDate,
  signIn,
} from "./helpers";

/** Mengatur paket toko tes (Pro boleh banyak PO); selalu dikembalikan ke Gratis setelah tiap tes. */
async function setMultiPo(enabled: boolean) {
  const store = await getTestStore();
  const { error } = await admin()
    .from("stores")
    .update({ plan: enabled ? "pro" : "gratis" })
    .eq("id", store.storeId);
  if (error) throw error;
}

async function openPos() {
  const store = await getTestStore();
  const { data, error } = await admin()
    .from("pre_orders")
    .select("id")
    .eq("store_id", store.storeId)
    .eq("status", "open");
  if (error) throw error;
  return data ?? [];
}

afterEach(async () => {
  await setMultiPo(false);
  const store = await getTestStore();
  await admin()
    .from("pre_orders")
    .update({ status: "closed" })
    .eq("store_id", store.storeId)
    .eq("status", "open");
});

describe("banyak PO dibuka bersamaan", () => {
  it("toko biasa tetap hanya boleh satu PO yang dibuka", async () => {
    const db = admin();
    await createPo(db, {}, null);
    const store = await getTestStore();
    const { error } = await db.from("pre_orders").insert({
      store_id: store.storeId,
      title: "PO kedua",
      status: "open",
      closes_at: new Date(Date.now() + 86_400_000).toISOString(),
      delivery_date: isoDate(4),
    });
    expect(error?.code).toBe("23505");
  });

  it("toko ber-izin boleh membuka beberapa PO sekaligus", async () => {
    const db = admin();
    await setMultiPo(true);
    await createPo(db, {}, null);
    const store = await getTestStore();
    const { error } = await db.from("pre_orders").insert({
      store_id: store.storeId,
      title: "PO kedua",
      status: "open",
      closes_at: new Date(Date.now() + 86_400_000).toISOString(),
      delivery_date: isoDate(4),
    });
    expect(error).toBeNull();
    expect((await openPos()).length).toBe(2);
  });

  it("mencabut izin tidak membuka PO yang sudah dibuka, tetapi PO baru ditolak", async () => {
    const db = admin();
    await setMultiPo(true);
    await createPo(db, {}, null);
    const store = await getTestStore();
    const insertOpen = () =>
      db.from("pre_orders").insert({
        store_id: store.storeId,
        title: "PO tambahan",
        status: "open",
        closes_at: new Date(Date.now() + 86_400_000).toISOString(),
        delivery_date: isoDate(4),
      });
    expect((await insertOpen()).error).toBeNull();
    expect((await openPos()).length).toBe(2);

    await setMultiPo(false);
    expect((await openPos()).length).toBe(2);
    expect((await insertOpen()).error?.code).toBe("23505");
  });

  it("owner tidak bisa menjadikan tokonya Pro sendiri", async () => {
    const owner = await signIn(DEMO_OWNER.email, DEMO_OWNER.password);
    const store = await getTestStore();
    const { error } = await owner
      .from("stores")
      .update({ plan: "pro" })
      .eq("id", store.storeId);
    expect(error).not.toBeNull();
    const { data } = await admin()
      .from("stores")
      .select("plan")
      .eq("id", store.storeId)
      .single();
    expect(data?.plan).toBe("gratis");
  });
});
