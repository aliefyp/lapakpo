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

  const { error } = productId
    ? await supabase
        .from("products")
        .update(product)
        .eq("id", productId)
        .eq("store_id", store.id)
    : await supabase
        .from("products")
        .insert({ ...product, store_id: store.id });
  if (error) return { error: "Menu belum tersimpan. Coba lagi." };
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
