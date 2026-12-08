"use server";

import { pointColumns, pointFromForm } from "@/lib/domain/location";
import { redirect } from "next/navigation";
import { SUGGEST_LIMIT, suggestionSearch } from "@/lib/domain/customers";
import { flash } from "@/lib/flash";
import { requireOwner } from "@/lib/owner";

export type CustomerState = {
  fields?: { name?: string };
  error?: string;
};

const text = (form: FormData, key: string, max: number) =>
  String(form.get(key) ?? "")
    .trim()
    .slice(0, max);
const isId = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

/**
 * Mengubah data pelanggan: nama, alamat, patokan, dan catatan owner. Nomor WA adalah identitasnya
 * dan cara terima mengikuti pesanan terbaru, jadi keduanya tidak pernah dibaca dari form. Pesanan
 * lama tidak berubah; ia menyimpan salinan nama dan alamatnya sendiri.
 */
export async function updateCustomer(
  customerId: string,
  _prev: CustomerState,
  form: FormData,
): Promise<CustomerState> {
  const { supabase, store } = await requireOwner();
  if (!store || !isId(customerId))
    return { error: "Pelanggan tidak ditemukan." };

  const name = text(form, "name", 80);
  if (!name) return { fields: { name: "Isi nama pelanggan." } };

  const { data, error } = await supabase
    .from("customers")
    .update({
      name,
      address: text(form, "address", 500) || null,
      address_note: text(form, "address_note", 200) || null,
      ...pointColumns("address", pointFromForm(form, "address")),
      notes: text(form, "notes", 500) || null,
    })
    .eq("id", customerId)
    .eq("store_id", store.id)
    .select("id")
    .maybeSingle();
  if (error || !data) return { error: "Pelanggan belum tersimpan. Coba lagi." };

  await flash("Pelanggan tersimpan.");
  redirect("/dashboard/pelanggan");
}

/** Menghapus pelanggan dari daftar; pesanannya tetap. Memesan lagi membuatnya muncul sebagai baru. */
export async function deleteCustomer(customerId: string) {
  const { supabase, store } = await requireOwner();
  if (!store || !isId(customerId)) return;
  const { error } = await supabase
    .from("customers")
    .delete()
    .eq("id", customerId)
    .eq("store_id", store.id);
  if (error) await flash("Pelanggan belum terhapus. Coba lagi.", "error");
  else await flash("Pelanggan dihapus.");
  redirect("/dashboard/pelanggan");
}

export type CustomerSuggestion = {
  id: string;
  name: string;
  wa: string;
  fulfillment: "pickup" | "delivery" | null;
  address: string | null;
  address_note: string | null;
  address_lat: number | null;
  address_lng: number | null;
  orders: number;
};

/**
 * Saran pelanggan saat owner mengetik nama atau nomor di form pesanan. Hanya pelanggan toko ini
 * (RLS dan `store_id`), paling baru memesan lebih dulu, maksimal lima. Isiannya yang terlalu
 * pendek tidak dicari.
 */
export async function searchCustomers(
  raw: string,
): Promise<CustomerSuggestion[]> {
  const { supabase, store } = await requireOwner();
  const search = suggestionSearch(String(raw ?? ""));
  if (!store || !search) return [];

  let query = supabase
    .from("customer_summaries")
    .select(
      "id, name, wa, fulfillment, address, address_note, address_lat, address_lng, order_count",
    )
    .eq("store_id", store.id)
    .order("last_order_at", { ascending: false, nullsFirst: false })
    .order("name")
    .limit(SUGGEST_LIMIT);
  query =
    search.kind === "wa"
      ? query.like("wa", `${search.prefix}%`)
      : query.ilike("name", search.pattern);
  const { data, error } = await query;
  if (error || !data) return [];
  return data.flatMap((c) =>
    c.id && c.name && c.wa
      ? [
          {
            id: c.id,
            name: c.name,
            wa: c.wa,
            fulfillment: c.fulfillment,
            address: c.address,
            address_note: c.address_note,
            address_lat: c.address_lat,
            address_lng: c.address_lng,
            orders: c.order_count ?? 0,
          },
        ]
      : [],
  );
}
