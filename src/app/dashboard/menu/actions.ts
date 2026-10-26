"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { requireOwner } from "@/lib/owner";

export type ProductState = {
  fields?: { name?: string; price?: string };
  error?: string;
};

const text = (form: FormData, key: string, max = 300) =>
  String(form.get(key) ?? "")
    .trim()
    .slice(0, max);

export async function saveProduct(
  productId: string | null,
  _prev: ProductState,
  form: FormData,
): Promise<ProductState> {
  const { supabase, store } = await requireOwner();
  if (!store) return { error: "Toko tidak ditemukan." };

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
  redirect("/dashboard/menu");
}

export async function setProductActive(productId: string, active: boolean) {
  const { supabase, store } = await requireOwner();
  if (!store) return;
  await supabase
    .from("products")
    .update({ is_active: active })
    .eq("id", productId)
    .eq("store_id", store.id);
  refresh();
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
  redirect("/dashboard/menu?tab=addon");
}

export async function setAddonActive(addonId: string, active: boolean) {
  const { supabase, store } = await requireOwner();
  if (!store) return;
  await supabase
    .from("addons")
    .update({ is_active: active })
    .eq("id", addonId)
    .eq("store_id", store.id);
  refresh();
}

/** Pesanan lama menyimpan salinan add-on, jadi menghapus tidak mengubah pesanan. */
export async function deleteAddon(addonId: string) {
  const { supabase, store } = await requireOwner();
  if (!store) return;
  await supabase
    .from("addons")
    .delete()
    .eq("id", addonId)
    .eq("store_id", store.id);
  redirect("/dashboard/menu?tab=addon");
}
