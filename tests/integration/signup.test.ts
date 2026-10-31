import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin, anon, signIn, type Db } from "./helpers";

describe("pendaftaran mandiri", () => {
  const email = `baru-${crypto.randomUUID().slice(0, 8)}@contoh.id`;
  let userId: string;
  let me: Db;

  beforeAll(async () => {
    const { data } = await admin().auth.admin.createUser({
      email,
      password: "sementara1",
      email_confirm: true,
    });
    userId = data.user!.id;
    me = await signIn(email, "sementara1");
  });

  afterAll(async () => {
    await admin().from("stores").delete().eq("owner_id", userId);
    await admin().auth.admin.deleteUser(userId);
  });

  it("creates a draft store with a random slug and no WhatsApp", async () => {
    const { data: id, error } = await me.rpc("ensure_store", {
      p_name: "Toko Siti",
    });
    expect(error).toBeNull();
    const { data: store } = await me
      .from("stores")
      .select("name, slug, wa_number, onboarded_at, owner_id")
      .eq("id", id!)
      .single();
    expect(store).toMatchObject({
      name: "Toko Siti",
      wa_number: null,
      onboarded_at: null,
      owner_id: userId,
    });
    expect(store!.slug).toMatch(/^toko-[0-9a-f]{5}$/);
  });

  it("is idempotent: a second call returns the same store", async () => {
    const first = await me.rpc("ensure_store", { p_name: "Toko Siti" });
    const second = await me.rpc("ensure_store", { p_name: "Nama Lain" });
    expect(second.data).toBe(first.data);
    const { count } = await admin()
      .from("stores")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", userId);
    expect(count).toBe(1);
  });

  it("survives parallel calls without a second store", async () => {
    const racer = `lomba-${crypto.randomUUID().slice(0, 8)}@contoh.id`;
    const { data } = await admin().auth.admin.createUser({
      email: racer,
      password: "sementara1",
      email_confirm: true,
    });
    const db = await signIn(racer, "sementara1");
    try {
      const results = await Promise.all(
        Array.from({ length: 4 }, () =>
          db.rpc("ensure_store", { p_name: "X" }),
        ),
      );
      expect(new Set(results.map((r) => r.data)).size).toBe(1);
    } finally {
      await admin().from("stores").delete().eq("owner_id", data.user!.id);
      await admin().auth.admin.deleteUser(data.user!.id);
    }
  });

  it("falls back to a generic name", async () => {
    const other = `kosong-${crypto.randomUUID().slice(0, 8)}@contoh.id`;
    const { data } = await admin().auth.admin.createUser({
      email: other,
      password: "sementara1",
      email_confirm: true,
    });
    const db = await signIn(other, "sementara1");
    try {
      const { data: id } = await db.rpc("ensure_store", { p_name: "  " });
      const { data: store } = await db
        .from("stores")
        .select("name")
        .eq("id", id!)
        .single();
      expect(store!.name).toBe("Toko saya");
    } finally {
      await admin().from("stores").delete().eq("owner_id", data.user!.id);
      await admin().auth.admin.deleteUser(data.user!.id);
    }
  });

  it("hides a draft store from visitors but not from its owner", async () => {
    const { data: id } = await me.rpc("ensure_store", { p_name: "Toko Siti" });
    const visitor = await anon().from("stores").select("id").eq("id", id!);
    expect(visitor.data).toEqual([]);
    const owner = await me.from("stores").select("id").eq("id", id!);
    expect(owner.data).toHaveLength(1);

    await me
      .from("stores")
      .update({ wa_number: "6281234567890" })
      .eq("id", id!);
    const after = await anon().from("stores").select("id").eq("id", id!);
    expect(after.data).toHaveLength(1);
  });

  it("is not callable without signing in", async () => {
    const { error } = await anon().rpc("ensure_store", { p_name: "Peretas" });
    expect(error).not.toBeNull();
  });
});
