"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { flash } from "@/lib/flash";
import { requireOwner } from "@/lib/owner";
import { validateGroup } from "@/lib/domain/variants";

export type ProductState = {
  fields?: { name?: string; price?: string };
  error?: string;
};

const text = (form: FormData, key: string, max = 300) =>
  String(form.get(key) ?? "")
    .trim()
    .slice(0, max);

/** HPP opsional dari form: kosong = belum diisi (null), bukan 0. */
const hppOf = (form: FormData, key: string, max: number) => {
  const digits = text(form, key, 20).replace(/\D/g, "");
  return digits ? Math.min(Number(digits), max) : null;
};

/**
 * Simpan modal per porsi (docs/hpp.md) di tabel biaya yang hanya bisa dibaca owner. null menghapus
 * HPP (kembali "belum diisi").
 */
async function saveCosts(
  supabase: OwnerClient,
  kind: "product" | "addon",
  rows: { id: string; hpp: number | null }[],
) {
  const set = rows.filter((r) => r.hpp !== null);
  const clear = rows.filter((r) => r.hpp === null).map((r) => r.id);
  const results = await Promise.all([
    set.length
      ? kind === "product"
        ? supabase
            .from("product_costs")
            .upsert(set.map((r) => ({ product_id: r.id, hpp: r.hpp! })))
        : supabase
            .from("addon_costs")
            .upsert(set.map((r) => ({ addon_id: r.id, hpp: r.hpp! })))
      : null,
    clear.length
      ? kind === "product"
        ? supabase.from("product_costs").delete().in("product_id", clear)
        : supabase.from("addon_costs").delete().in("addon_id", clear)
      : null,
  ]);
  return results.find((r) => r?.error)?.error ?? null;
}

const COST_FAILED = (what: string) =>
  `${what} tersimpan, tapi modal per porsi belum. Buka lagi lalu simpan.`;

export async function saveProduct(
  productId: string | null,
  _prev: ProductState,
  form: FormData,
): Promise<ProductState> {
  const { supabase, store } = await requireOwner();
  if (!store) return { error: "Toko tidak ditemukan." };
  if (form.get("has_variants") === "1")
    return saveGroup(supabase, store.id, productId, form);

  const name = text(form, "name", 80);
  const priceDigits = text(form, "base_price", 20).replace(/\D/g, "");
  const fields: ProductState["fields"] = {};
  if (!name) fields.name = "Isi nama menu.";
  if (!priceDigits) fields.price = "Isi harga.";
  if (Object.keys(fields).length > 0) return { fields };

  const photo = text(form, "photo_path", 300);
  const product = {
    name,
    description: text(form, "description", 300) || null,
    base_price: Math.min(Number(priceDigits), 1_000_000_000),
    // Hanya terima foto dari folder toko sendiri.
    photo_path: photo.startsWith(`toko/${store.id}/`) ? photo : null,
    is_active: form.get("is_active") === "on",
    // Form tanpa pilihan kategori (toko belum punya kategori) tidak mengubah kategori menu.
    ...(form.has("category_present")
      ? {
          category_id: /^[0-9a-f-]{36}$/i.test(text(form, "category_id", 36))
            ? text(form, "category_id", 36)
            : null,
        }
      : {}),
  };

  const { data: saved, error } = productId
    ? await supabase
        .from("products")
        .update(product)
        .eq("id", productId)
        .eq("store_id", store.id)
        .select("id")
        .maybeSingle()
    : await supabase
        .from("products")
        .insert({ ...product, store_id: store.id })
        .select("id")
        .single();
  if (error || !saved) return { error: "Menu belum tersimpan. Coba lagi." };
  if (
    await saveCosts(supabase, "product", [
      { id: saved.id, hpp: hppOf(form, "hpp", 1_000_000_000) },
    ])
  )
    return { error: COST_FAILED("Menu") };
  // Form tanpa bagian add-on (toko belum punya add-on) tidak mengubah pemasangan.
  if (form.has("addons_present")) {
    const linkError = await syncLinks(
      supabase,
      "product_id",
      saved.id,
      ids(form, "addon_ids"),
    );
    if (linkError)
      return {
        error:
          "Menu tersimpan, tapi pilihan add-on belum. Buka lagi lalu simpan.",
      };
  }
  await flash("Menu tersimpan.");
  redirect("/dashboard/menu");
}

/** Menu bervarian: induk dan semua variannya disimpan dalam satu transaksi database. */
async function saveGroup(
  supabase: OwnerClient,
  storeId: string,
  productId: string | null,
  form: FormData,
): Promise<ProductState> {
  type Row = {
    id?: string;
    variant_name: string;
    base_price: number;
    photo_path: string;
    is_active: boolean;
  };
  /** HPP per nama varian; varian baru belum punya id sebelum disimpan. */
  const hppByName = new Map<string, number | null>();
  let variants: Row[];
  try {
    const parsed = JSON.parse(text(form, "variants", 20000)) as unknown;
    if (!Array.isArray(parsed)) throw new Error("bukan daftar");
    variants = parsed.slice(0, 50).map((v) => {
      const photo = String(v?.photo_path ?? "");
      return {
        id: /^[0-9a-f-]{36}$/i.test(String(v?.id ?? ""))
          ? String(v.id)
          : undefined,
        variant_name: String(v?.variant_name ?? "").trim(),
        base_price: Math.min(
          Math.max(Math.trunc(Number(v?.base_price) || 0), 0),
          1_000_000_000,
        ),
        // Hanya terima foto dari folder toko sendiri.
        photo_path: photo.startsWith(`toko/${storeId}/`) ? photo : "",
        is_active: v?.is_active !== false,
      };
    });
    parsed.slice(0, 50).forEach((v) => {
      const hpp = Number(v?.hpp);
      hppByName.set(
        String(v?.variant_name ?? "").trim(),
        v?.hpp === null || v?.hpp === undefined || !Number.isFinite(hpp)
          ? null
          : Math.min(Math.max(Math.trunc(hpp), 0), 1_000_000_000),
      );
    });
  } catch {
    return { error: "Data varian tidak terbaca. Muat ulang halaman ini." };
  }

  const name = text(form, "name", 200);
  const label = text(form, "variant_label", 100);
  const invalid = validateGroup({
    name,
    label,
    variants: variants.map((v) => ({
      name: v.variant_name,
      price: String(v.base_price),
      is_active: v.is_active,
    })),
  });
  if (invalid) {
    const first =
      invalid.name ??
      invalid.label ??
      invalid.variants ??
      Object.values(invalid.rows)
        .map((row) => row.name ?? row.price)
        .find(Boolean);
    return {
      fields: invalid.name ? { name: invalid.name } : undefined,
      error: first ?? "Isian menu belum benar.",
    };
  }

  const photo = text(form, "photo_path", 300);
  const { data: groupId, error } = await supabase.rpc("save_product_group", {
    // null berarti menu baru; tipe yang dibuat Supabase tidak mengenal null untuk uuid.
    p_product_id: productId as string,
    p_group: {
      store_id: storeId,
      name,
      description: text(form, "description", 300),
      photo_path: photo.startsWith(`toko/${storeId}/`) ? photo : "",
      is_active: form.get("is_active") === "on",
      variant_label: label,
      ...(form.has("category_present")
        ? { category_id: text(form, "category_id", 36) }
        : {}),
    },
    p_variants: variants,
  });
  if (error) {
    if (error.code === "23505")
      return { error: "Nama varian tidak boleh kembar." };
    if (error.code === "23514")
      return {
        error: "Isian menu belum benar. Periksa nama dan jumlah varian.",
      };
    console.error("save_product_group failed", error);
    return { error: "Menu belum tersimpan. Coba lagi." };
  }
  const { data: kids } = await supabase
    .from("products")
    .select("id, variant_name")
    .eq("parent_id", groupId);
  const costError = await saveCosts(
    supabase,
    "product",
    (kids ?? [])
      .filter((k) => hppByName.has(k.variant_name ?? ""))
      .map((k) => ({ id: k.id, hpp: hppByName.get(k.variant_name ?? "")! })),
  );
  if (costError) return { error: COST_FAILED("Menu") };
  await flash("Menu tersimpan.");
  redirect("/dashboard/menu");
}

export type ToggleResult = { ok: boolean; message: string };

export async function setProductActive(
  productId: string,
  active: boolean,
): Promise<ToggleResult> {
  const { supabase, store } = await requireOwner();
  if (!store) return { ok: false, message: "Toko tidak ditemukan." };
  const { error } = await supabase
    .from("products")
    .update({ is_active: active })
    .eq("id", productId)
    .eq("store_id", store.id);
  if (error)
    return {
      ok: false,
      message: "Menu belum berubah. Periksa sinyal, lalu coba lagi.",
    };
  refresh();
  return {
    ok: true,
    message: active
      ? "Menu tampil lagi di toko."
      : "Menu disembunyikan dari pemesan.",
  };
}

/** Daftar uuid dari kotak centang `key` (mis. menu yang memakai add-on). */
const ids = (form: FormData, key: string) => [
  ...new Set(
    form
      .getAll(key)
      .map(String)
      .filter((v) => /^[0-9a-f-]{36}$/i.test(v)),
  ),
];

type OwnerClient = Awaited<ReturnType<typeof requireOwner>>["supabase"];

/**
 * Samakan pemasangan add-on ↔ menu dari satu sisi. Pemicu database menolak pasangan lintas
 * toko, jadi id dari form tidak bisa menyambungkan data toko lain.
 */
async function syncLinks(
  supabase: OwnerClient,
  side: "product_id" | "addon_id",
  id: string,
  others: string[],
) {
  const other = side === "product_id" ? "addon_id" : "product_id";
  const { data: current } = await supabase
    .from("product_addons")
    .select("product_id, addon_id")
    .eq(side, id);
  const have = new Set((current ?? []).map((row) => row[other]));
  const remove = [...have].filter((x) => !others.includes(x));
  const add = others.filter((x) => !have.has(x));
  if (remove.length > 0) {
    const { error } = await supabase
      .from("product_addons")
      .delete()
      .eq(side, id)
      .in(other, remove);
    if (error) return error;
  }
  if (add.length > 0) {
    const { error } = await supabase
      .from("product_addons")
      .insert(
        add.map((x) =>
          side === "product_id"
            ? { product_id: id, addon_id: x }
            : { product_id: x, addon_id: id },
        ),
      );
    if (error) return error;
  }
  return null;
}

export type AddonState = {
  fields?: { name?: string; price?: string };
  error?: string;
};

export async function saveAddon(
  addonId: string | null,
  _prev: AddonState,
  form: FormData,
): Promise<AddonState> {
  const { supabase, store } = await requireOwner();
  if (!store) return { error: "Toko tidak ditemukan." };

  const name = text(form, "name", 60);
  const priceDigits = text(form, "price", 20).replace(/\D/g, "");
  const fields: AddonState["fields"] = {};
  if (!name) fields.name = "Isi nama add-on.";
  if (!priceDigits)
    fields.price = "Isi harga tambahan. Tulis 0 kalau tambahan ini gratis.";
  if (Object.keys(fields).length > 0) return { fields };

  const addon = {
    name,
    price: Math.min(Number(priceDigits), 10_000_000),
    is_active: form.get("is_active") === "on",
  };
  const { data: saved, error } = addonId
    ? await supabase
        .from("addons")
        .update(addon)
        .eq("id", addonId)
        .eq("store_id", store.id)
        .select("id")
        .maybeSingle()
    : await supabase
        .from("addons")
        .insert({ ...addon, store_id: store.id })
        .select("id")
        .single();
  if (error || !saved) return { error: "Add-on belum tersimpan. Coba lagi." };
  if (
    await saveCosts(supabase, "addon", [
      { id: saved.id, hpp: hppOf(form, "hpp", 10_000_000) },
    ])
  )
    return { error: COST_FAILED("Add-on") };

  const linkError = await syncLinks(
    supabase,
    "addon_id",
    saved.id,
    ids(form, "product_ids"),
  );
  if (linkError)
    return {
      error:
        "Add-on tersimpan, tapi pilihan menunya belum. Buka lagi lalu simpan.",
    };
  await flash("Add-on tersimpan.");
  redirect("/dashboard/menu?tab=addon");
}

export async function setAddonActive(
  addonId: string,
  active: boolean,
): Promise<ToggleResult> {
  const { supabase, store } = await requireOwner();
  if (!store) return { ok: false, message: "Toko tidak ditemukan." };
  const { error } = await supabase
    .from("addons")
    .update({ is_active: active })
    .eq("id", addonId)
    .eq("store_id", store.id);
  if (error)
    return {
      ok: false,
      message: "Add-on belum berubah. Periksa sinyal, lalu coba lagi.",
    };
  refresh();
  return {
    ok: true,
    message: active
      ? "Add-on tampil lagi di toko."
      : "Add-on disembunyikan dari pemesan.",
  };
}

/** Pesanan lama menyimpan salinan add-on, jadi menghapus tidak mengubah pesanan. */
export async function deleteAddon(addonId: string) {
  const { supabase, store } = await requireOwner();
  if (!store) return;
  const { error } = await supabase
    .from("addons")
    .delete()
    .eq("id", addonId)
    .eq("store_id", store.id);
  if (error) await flash("Add-on belum terhapus. Coba lagi.", "error");
  else await flash("Add-on dihapus.");
  redirect("/dashboard/menu?tab=addon");
}

export type CategoryState = { fields?: { name?: string }; error?: string };

/** Kategori menu: nama, deskripsi, dan menu yang masuk ke dalamnya (satu menu satu kategori). */
export async function saveCategory(
  categoryId: string | null,
  _prev: CategoryState,
  form: FormData,
): Promise<CategoryState> {
  const { supabase, store } = await requireOwner();
  if (!store) return { error: "Toko tidak ditemukan." };
  const name = text(form, "name", 60);
  if (!name) return { fields: { name: "Isi nama kategori." } };
  const category = {
    name,
    description: text(form, "description", 300) || null,
  };

  let id = categoryId;
  if (id) {
    const { error } = await supabase
      .from("categories")
      .update(category)
      .eq("id", id)
      .eq("store_id", store.id);
    if (error) return { error: "Kategori belum tersimpan. Coba lagi." };
  } else {
    // Kategori baru tampil paling bawah.
    const { data: last } = await supabase
      .from("categories")
      .select("sort")
      .eq("store_id", store.id)
      .order("sort", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { data, error } = await supabase
      .from("categories")
      .insert({ ...category, store_id: store.id, sort: (last?.sort ?? 0) + 1 })
      .select("id")
      .single();
    if (error || !data)
      return { error: "Kategori belum tersimpan. Coba lagi." };
    id = data.id;
  }

  const chosen = ids(form, "product_ids");
  const { error: clearError } = await supabase
    .from("products")
    .update({ category_id: null })
    .eq("store_id", store.id)
    .eq("category_id", id)
    .not(
      "id",
      "in",
      `(${chosen.length ? chosen.join(",") : "00000000-0000-0000-0000-000000000000"})`,
    );
  const { error: setError } = chosen.length
    ? await supabase
        .from("products")
        .update({ category_id: id })
        .eq("store_id", store.id)
        .in("id", chosen)
    : { error: null };
  if (clearError || setError)
    return {
      error:
        "Kategori tersimpan, tapi pilihan menunya belum. Buka lagi lalu simpan.",
    };
  await flash("Kategori tersimpan.");
  redirect("/dashboard/menu?tab=kategori");
}

/** Menu di dalamnya tidak ikut terhapus; menu itu menjadi tanpa kategori. */
export async function deleteCategory(categoryId: string) {
  const { supabase, store } = await requireOwner();
  if (!store) return;
  const { error } = await supabase
    .from("categories")
    .delete()
    .eq("id", categoryId)
    .eq("store_id", store.id);
  if (error) await flash("Kategori belum terhapus. Coba lagi.", "error");
  else await flash("Kategori dihapus.");
  redirect("/dashboard/menu?tab=kategori");
}

const UUID = /^[0-9a-f-]{36}$/i;

/** Urutan kategori hasil seret: `sort` mengikuti posisi di daftar. */
export async function reorderCategories(
  categoryIds: string[],
): Promise<ToggleResult> {
  const { supabase, store } = await requireOwner();
  if (!store) return { ok: false, message: "Toko tidak ditemukan." };
  const order = [...new Set(categoryIds.filter((id) => UUID.test(id)))].slice(
    0,
    200,
  );
  const results = await Promise.all(
    order.map((id, index) =>
      supabase
        .from("categories")
        .update({ sort: index + 1 })
        .eq("id", id)
        .eq("store_id", store.id),
    ),
  );
  if (results.some((r) => r.error))
    return {
      ok: false,
      message: "Urutan belum tersimpan. Periksa sinyal, lalu coba lagi.",
    };
  refresh();
  return { ok: true, message: "Urutan kategori tersimpan." };
}

export type MenuLayout = { categoryId: string | null; productIds: string[] }[];

/**
 * Susunan menu hasil seret: kategori tiap menu dan urutannya. `sort` menu berjalan menurut urutan
 * kelompok lalu posisi di dalamnya. Varian ikut kategori induknya lewat pemicu database.
 */
export async function saveMenuLayout(
  layout: MenuLayout,
): Promise<ToggleResult> {
  const { supabase, store } = await requireOwner();
  if (!store) return { ok: false, message: "Toko tidak ditemukan." };
  const seen = new Set<string>();
  const rows: { id: string; category_id: string | null; sort: number }[] = [];
  for (const group of layout.slice(0, 201)) {
    const categoryId =
      group.categoryId && UUID.test(group.categoryId) ? group.categoryId : null;
    for (const id of group.productIds) {
      if (!UUID.test(id) || seen.has(id)) continue;
      seen.add(id);
      rows.push({ id, category_id: categoryId, sort: rows.length + 1 });
    }
  }
  if (rows.length > 1000)
    return { ok: false, message: "Terlalu banyak menu sekaligus." };
  const results = await Promise.all(
    rows.map(({ id, ...changes }) =>
      supabase
        .from("products")
        .update(changes)
        .eq("id", id)
        .eq("store_id", store.id)
        .is("parent_id", null),
    ),
  );
  if (results.some((r) => r.error))
    return {
      ok: false,
      message: "Susunan menu belum tersimpan. Periksa sinyal, lalu coba lagi.",
    };
  refresh();
  return { ok: true, message: "Susunan menu tersimpan." };
}
