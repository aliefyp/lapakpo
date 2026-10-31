"use server";

import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/owner";
import { normalizeWa } from "@/lib/domain/whatsapp";
import { slugError } from "@/lib/domain/store-setup";

export type StepState = { fields?: Record<string, string>; error?: string };

const text = (form: FormData, key: string, max: number) =>
  String(form.get(key) ?? "")
    .trim()
    .slice(0, max);

/** Menandai onboarding selesai (diisi atau dilewati) supaya tidak ditawarkan lagi. */
async function markDone() {
  const { supabase, store } = await requireOwner();
  if (store && !store.onboarded_at)
    await supabase
      .from("stores")
      .update({ onboarded_at: new Date().toISOString() })
      .eq("id", store.id);
}

/** Lewati dari langkah mana pun: sisa data bisa dilengkapi nanti dari Dashboard. */
export async function skipOnboarding() {
  await markDone();
  redirect("/dashboard");
}

export async function saveBasics(
  _prev: StepState,
  form: FormData,
): Promise<StepState> {
  const { supabase, store } = await requireOwner();
  if (!store) redirect("/masuk");

  const name = text(form, "name", 80);
  const slug = text(form, "slug", 40).toLowerCase();
  const fields: Record<string, string> = {};
  if (!name) fields.name = "Isi nama toko.";
  const problem = slugError(slug);
  if (problem) fields.slug = problem;
  if (Object.keys(fields).length > 0) return { fields };

  const { error } = await supabase
    .from("stores")
    .update({ name, slug })
    .eq("id", store.id);
  if (error) {
    if (error.code === "23505")
      return {
        fields: { slug: "Link ini sudah dipakai toko lain. Pilih yang lain." },
      };
    return { error: "Belum tersimpan. Coba lagi." };
  }
  redirect("/mulai?langkah=2");
}

export async function saveContact(
  _prev: StepState,
  form: FormData,
): Promise<StepState> {
  const { supabase, store } = await requireOwner();
  if (!store) redirect("/masuk");

  const wa = normalizeWa(text(form, "wa", 30));
  if (!wa)
    return {
      fields: { wa: "Nomor WhatsApp belum benar. Contoh: 0812 3456 7890." },
    };

  const { error } = await supabase
    .from("stores")
    .update({
      wa_number: wa,
      pickup_address: text(form, "pickup_address", 300) || null,
      onboarded_at: new Date().toISOString(),
    })
    .eq("id", store.id);
  if (error) return { error: "Belum tersimpan. Coba lagi." };
  redirect("/mulai?langkah=3");
}
