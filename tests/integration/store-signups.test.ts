import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin, anon, signIn, type Db } from "./helpers";

describe("asal pendaftaran", () => {
  const email = `asal-${crypto.randomUUID().slice(0, 8)}@contoh.id`;
  let userId: string;
  let storeId: string;
  let owner: Db;

  beforeAll(async () => {
    const { data } = await admin().auth.admin.createUser({
      email,
      password: "sementara1",
      email_confirm: true,
    });
    userId = data.user!.id;
    owner = await signIn(email, "sementara1");
    const { data: id } = await owner.rpc("ensure_store", { p_name: "Toko" });
    storeId = id!;
  });

  afterAll(async () => {
    await admin().from("stores").delete().eq("owner_id", userId);
    await admin().auth.admin.deleteUser(userId);
  });

  it("keeps the first source and reports a new row only once", async () => {
    const save = (utm_source: string) =>
      admin()
        .from("store_signups")
        .upsert(
          { store_id: storeId, source: { utm_source } },
          { onConflict: "store_id", ignoreDuplicates: true },
        )
        .select("store_id");

    expect((await save("instagram")).data).toHaveLength(1);
    expect((await save("tiktok")).data).toHaveLength(0);
    const { data } = await admin()
      .from("store_signups")
      .select("source")
      .eq("store_id", storeId)
      .single();
    expect(data!.source).toEqual({ utm_source: "instagram" });
  });

  it("is closed to visitors and to the store owner", async () => {
    for (const client of [anon(), owner]) {
      const read = await client.from("store_signups").select("store_id");
      expect(read.data ?? []).toHaveLength(0);
      const write = await client
        .from("store_signups")
        .insert({ store_id: storeId });
      expect(write.error).not.toBeNull();
    }
  });
});
