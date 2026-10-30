import { beforeAll, describe, expect, it } from "vitest";
import {
  DEMO_OWNER,
  DEMO_STORE_ID,
  admin,
  anon,
  createOrder,
  createPo,
  getTestStore,
  orderArgs,
  signIn,
  type Db,
} from "./helpers";

const variants = (names: string[], price = 85000) =>
  names.map((variant_name) => ({ variant_name, base_price: price }));

describe("varian menu", () => {
  let owner: Db;
  let storeId: string;

  beforeAll(async () => {
    owner = await signIn(DEMO_OWNER.email, DEMO_OWNER.password);
    storeId = (await getTestStore()).storeId;
  });

  async function saveGroup(
    name: string,
    names: string[],
    productId: string | null = null,
    extra: object = {},
  ) {
    // Mengubah menu yang sudah ada selalu mengirim id varian, seperti form owner.
    const existing = productId ? await children(productId) : [];
    const { data, error } = await owner.rpc("save_product_group", {
      p_product_id: productId as string,
      p_group: { store_id: storeId, name, variant_label: "Ukuran", ...extra },
      p_variants: variants(names).map((v) => ({
        ...v,
        id: existing.find((k) => k.variant_name === v.variant_name)?.id,
      })),
    });
    if (error) throw error;
    return data as string;
  }

  const children = async (parentId: string) =>
    (
      await admin()
        .from("products")
        .select("id, name, variant_name, sort, is_active, base_price")
        .eq("parent_id", parentId)
        .order("sort")
    ).data ?? [];

  it("creates a group and composes the variant names", async () => {
    const id = await saveGroup("Kaos Polos", ["S", "M", "L"]);
    const { data: group } = await admin()
      .from("products")
      .select("name, variant_label, base_price, parent_id")
      .eq("id", id)
      .single();
    expect(group).toEqual({
      name: "Kaos Polos",
      variant_label: "Ukuran",
      base_price: 0,
      parent_id: null,
    });
    const kids = await children(id);
    expect(kids.map((k) => [k.name, k.sort])).toEqual([
      ["Kaos Polos · S", 1],
      ["Kaos Polos · M", 2],
      ["Kaos Polos · L", 3],
    ]);
  });

  it("renames variants when the group is renamed, but keeps old orders", async () => {
    const id = await saveGroup("Kemeja", ["M", "L"]);
    const [m] = await children(id);
    const { po } = await createPo(admin());
    const { data: item } = await admin()
      .from("po_items")
      .insert({ pre_order_id: po.id, product_id: m.id, price: 90000, quota: 5 })
      .select()
      .single();
    const order = await createOrder(
      admin(),
      orderArgs({
        p_pre_order_id: po.id,
        p_items: [{ po_item_id: item!.id, qty: 1 }],
      }),
    );
    expect(order.ok).toBe(true);

    await saveGroup("Kemeja Linen", ["M", "L"], id);
    const kids = await children(id);
    expect(kids.map((k) => k.name)).toEqual([
      "Kemeja Linen · M",
      "Kemeja Linen · L",
    ]);
    if (!order.ok) return;
    const { data: line } = await admin()
      .from("order_items")
      .select("product_name")
      .eq("order_id", order.order_id)
      .single();
    expect(line?.product_name).toBe("Kemeja · M");
  });

  it("keeps variants in the group's category", async () => {
    const db = admin();
    const { data: category } = await db
      .from("categories")
      .insert({ store_id: storeId, name: "Pakaian" })
      .select()
      .single();
    const id = await saveGroup("Jaket", ["M", "L"], null, {
      category_id: category!.id,
    });
    expect((await children(id)).length).toBe(2);
    const { data: kids } = await db
      .from("products")
      .select("category_id")
      .eq("parent_id", id);
    expect(kids?.every((k) => k.category_id === category!.id)).toBe(true);
    await db.from("categories").delete().eq("id", category!.id);
  });

  it("refuses a group with fewer than two variants", async () => {
    await expect(saveGroup("Topi", ["All size"])).rejects.toMatchObject({
      message: expect.stringMatching(/minimal dua varian/),
    });
  });

  it("refuses duplicate variant names, ignoring case", async () => {
    await expect(saveGroup("Celana", ["M", "m"])).rejects.toBeDefined();
    const { data } = await admin()
      .from("products")
      .select("id")
      .eq("store_id", storeId)
      .eq("name", "Celana");
    // Transaksi dibatalkan: induknya pun tidak tersimpan.
    expect(data).toEqual([]);
  });

  it("limits the group name so the composed name fits", async () => {
    await expect(saveGroup("x".repeat(51), ["S", "M"])).rejects.toBeDefined();
    await expect(
      saveGroup("Kaos", ["x".repeat(26), "M"]),
    ).rejects.toBeDefined();
  });

  it("does not let a group be ordered, only its variants", async () => {
    const id = await saveGroup("Sweater", ["S", "M"]);
    const { po } = await createPo(admin());
    const { error } = await admin()
      .from("po_items")
      .insert({ pre_order_id: po.id, product_id: id, price: 1, quota: null });
    expect(error?.message).toMatch(/menu induk tidak bisa dipesan/);
  });

  it("keeps the hierarchy one level deep and in one store", async () => {
    const db = admin();
    const id = await saveGroup("Hoodie", ["S", "M"]);
    const [child] = await children(id);
    // Anak tidak boleh punya anak.
    const nested = await db.from("products").insert({
      store_id: storeId,
      name: "x",
      base_price: 1,
      parent_id: child.id,
      variant_name: "XL",
    });
    expect(nested.error?.message).toMatch(/tidak punya pilihan varian/);
    // Induk dari toko lain ditolak.
    const { data: foreign } = await db
      .from("products")
      .insert({
        store_id: DEMO_STORE_ID,
        name: "Induk Toko Demo",
        base_price: 0,
        variant_label: "Ukuran",
      })
      .select()
      .single();
    const cross = await db.from("products").insert({
      store_id: storeId,
      name: "x",
      base_price: 1,
      parent_id: foreign!.id,
      variant_name: "M",
    });
    expect(cross.error?.message).toMatch(/satu toko/);
    await db.from("products").delete().eq("id", foreign!.id);
  });

  it("hides used variants and deletes unused ones when they are removed", async () => {
    const id = await saveGroup("Rok", ["S", "M", "L"]);
    const [s, m, l] = await children(id);
    const { po } = await createPo(admin());
    await admin()
      .from("po_items")
      .insert({ pre_order_id: po.id, product_id: m.id, price: 1, quota: null });

    // Simpan dengan hanya S dan L: M sudah dipakai PO (disembunyikan), tidak dihapus.
    const { error } = await owner.rpc("save_product_group", {
      p_product_id: id,
      p_group: { store_id: storeId, name: "Rok", variant_label: "Ukuran" },
      p_variants: [
        { id: s.id, variant_name: "S", base_price: 85000 },
        { id: l.id, variant_name: "L", base_price: 85000 },
      ],
    });
    expect(error).toBeNull();
    const kids = await children(id);
    expect(kids.map((k) => [k.variant_name, k.is_active])).toEqual([
      ["S", true],
      ["L", true],
      ["M", false],
    ]);

    // Hapus S (belum dipakai): benar-benar hilang.
    await owner.rpc("save_product_group", {
      p_product_id: id,
      p_group: { store_id: storeId, name: "Rok", variant_label: "Ukuran" },
      p_variants: [
        { id: l.id, variant_name: "L", base_price: 85000 },
        { variant_name: "XL", base_price: 95000 },
      ],
    });
    expect((await children(id)).map((k) => k.variant_name)).toEqual([
      "L",
      "XL",
      "M",
    ]);
  });

  it("has a quota per variant that never oversells", async () => {
    const id = await saveGroup("Tas", ["Kecil", "Besar"]);
    const [kecil, besar] = await children(id);
    const { po } = await createPo(admin());
    const { data: items } = await admin()
      .from("po_items")
      .insert([
        { pre_order_id: po.id, product_id: kecil.id, price: 50000, quota: 1 },
        { pre_order_id: po.id, product_id: besar.id, price: 70000, quota: 3 },
      ])
      .select();
    const itemKecil = items!.find((i) => i.product_id === kecil.id)!;
    const itemBesar = items!.find((i) => i.product_id === besar.id)!;

    const place = (itemId: string) =>
      createOrder(
        admin(),
        orderArgs({
          p_pre_order_id: po.id,
          p_items: [{ po_item_id: itemId, qty: 1 }],
        }),
      );
    const results = await Promise.all([
      place(itemKecil.id),
      place(itemKecil.id),
      place(itemKecil.id),
      place(itemBesar.id),
      place(itemBesar.id),
    ]);
    const ok = (r: (typeof results)[number]) => r.ok;
    // Kecil (kuota 1): satu berhasil. Besar (kuota 3): kedua pesanan berhasil, tak terganggu.
    expect(results.slice(0, 3).filter(ok)).toHaveLength(1);
    expect(results.slice(3).filter(ok)).toHaveLength(2);
  });

  it("refuses add-ons on variant menus", async () => {
    const id = await saveGroup("Mug", ["Putih", "Hitam"]);
    const [child] = await children(id);
    const { data: addon } = await admin()
      .from("addons")
      .insert({ store_id: storeId, name: "Kotak kado", price: 5000 })
      .select()
      .single();
    for (const productId of [id, child.id]) {
      const { error } = await admin()
        .from("product_addons")
        .insert({ product_id: productId, addon_id: addon!.id });
      expect(error?.message).toMatch(/belum mendukung add-on/);
    }
    await admin().from("addons").delete().eq("id", addon!.id);
  });

  it("is readable by the public but writable only by the owner", async () => {
    const id = await saveGroup("Dompet", ["Coklat", "Hitam"]);
    const { data } = await anon()
      .from("products")
      .select("id")
      .eq("parent_id", id);
    expect(data).toHaveLength(2);
    const denied = await anon().rpc("save_product_group", {
      p_product_id: id,
      p_group: { store_id: storeId, name: "Dompet", variant_label: "Warna" },
      p_variants: variants(["Coklat", "Hitam"]),
    });
    expect(denied.error).not.toBeNull();
  });
});
