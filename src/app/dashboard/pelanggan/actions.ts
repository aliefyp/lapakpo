"use server";

import { redirect } from "next/navigation";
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
