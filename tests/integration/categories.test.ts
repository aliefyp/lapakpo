import { describe, expect, it } from "vitest";
import { admin, getTestStore } from "./helpers";

describe("kategori menu", () => {
  it("keeps menus when their category is deleted", async () => {
    const db = admin();
    const store = await getTestStore();
    const { data: category } = await db
      .from("categories")
      .insert({ store_id: store.storeId, name: "Kue Kering" })
      .select()
      .single();
    await db
      .from("products")
      .update({ category_id: category!.id })
      .eq("id", store.nastar);
    await db.from("categories").delete().eq("id", category!.id);
    const { data: product } = await db
      .from("products")
      .select("id, category_id")
      .eq("id", store.nastar)
      .single();
    expect(product).toEqual({ id: store.nastar, category_id: null });
  });

  it("refuses another store's category", async () => {
    const db = admin();
    const store = await getTestStore();
    const { data: other } = await db
      .from("categories")
      .insert({
        store_id: "22222222-2222-2222-2222-222222222222",
        name: "Milik toko demo",
      })
      .select()
      .single();
    const { error } = await db
      .from("products")
      .update({ category_id: other!.id })
      .eq("id", store.brownies);
    expect(error?.message).toMatch(/bukan milik toko/);
    await db.from("categories").delete().eq("id", other!.id);
  });
});
