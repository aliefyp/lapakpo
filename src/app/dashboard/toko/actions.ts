"use server";

import { refresh } from "next/cache";
import { requireOwner } from "@/lib/owner";
import { normalizeWa } from "@/lib/domain/whatsapp";
import { slugError } from "@/lib/domain/store-setup";
import { THEMES } from "@/lib/themes";
import { parseQris } from "@/lib/domain/qris";
import { pointColumns, pointFromForm } from "@/lib/domain/location";

export type StoreField = "name" | "slug" | "wa";
export type StoreState = {
  fields?: Partial<Record<StoreField, string>>;
  error?: string;
  saved?: boolean;
};

const TIMEZONES = ["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"] as const;
const text = (form: FormData, key: string, max = 300) =>
  String(form.get(key) ?? "")
    .trim()
    .slice(0, max);

export async function updateStore(
  _prev: StoreState,
  form: FormData,
): Promise<StoreState> {
  const { supabase, store } = await requireOwner();
  if (!store) return { error: "Toko tidak ditemukan." };

  const fields: StoreState["fields"] = {};
  const name = text(form, "name", 80);
  const slug = text(form, "slug", 40).toLowerCase();
  const wa = normalizeWa(text(form, "wa", 30));
  if (!name) fields.name = "Isi nama toko.";
  const slugProblem = slugError(slug);
  if (slugProblem) fields.slug = slugProblem;
  if (!wa) fields.wa = "Nomor WhatsApp belum benar. Contoh: 0812 3456 7890.";
  if (Object.keys(fields).length > 0) return { fields };

  const theme = text(form, "theme_key");
  const timezone = text(form, "timezone");
  const logo = text(form, "logo_path", 300);
  const qris = text(form, "payment_qris_path", 300);
  // Kode QRIS dari klien diperiksa ulang: harus QRIS utuh (CRC benar), dan hanya bila gambarnya ada.
  const qrisPayload = text(form, "payment_qris_payload", 1000);
  const pickup = pointFromForm(form, "pickup");
  const { error } = await supabase
    .from("stores")
    .update({
      name,
      slug,
      wa_number: wa!,
      description: text(form, "description", 300) || null,
      pickup_address: text(form, "pickup_address", 300) || null,
      ...pointColumns("pickup", pickup),
      // Titik menggantikan link Google Maps lama; tanpa titik, link lama tetap dipakai.
      ...(pickup ? { pickup_maps_url: null } : {}),
      timezone: TIMEZONES.find((t) => t === timezone) ?? store.timezone,
      theme_key: THEMES.find((t) => t.key === theme)?.key ?? store.theme_key,
      logo_path: logo.startsWith(`toko/${store.id}/`) ? logo : null,
      payment_info: text(form, "payment_info", 1000) || null,
      // Hanya terima gambar dari folder toko sendiri.
      payment_qris_path: qris.startsWith(`toko/${store.id}/`) ? qris : null,
      payment_qris_payload:
        qris.startsWith(`toko/${store.id}/`) && parseQris(qrisPayload)
          ? qrisPayload
          : null,
    })
    .eq("id", store.id);
  if (error) {
    if (error.code === "23505")
      return {
        fields: { slug: "Link ini sudah dipakai toko lain. Pilih yang lain." },
      };
    return { error: "Pengaturan belum tersimpan. Coba lagi." };
  }
  refresh();
  return { saved: true };
}

export type PasswordState = { error?: string; saved?: boolean };

export async function changePassword(
  _prev: PasswordState,
  form: FormData,
): Promise<PasswordState> {
  const { supabase } = await requireOwner();
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  if (password.length < 8) return { error: "Kata sandi minimal 8 karakter." };
  if (password !== confirm) return { error: "Kedua kata sandi belum sama." };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "Kata sandi belum tersimpan. Coba lagi." };
  return { saved: true };
}
