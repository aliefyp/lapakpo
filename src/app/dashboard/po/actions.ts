"use server";

import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/owner";
import { localDateTimeToUtc } from "@/lib/domain/schedule";

export type PoField = "title" | "dates" | "closes_at" | "fulfillment" | "items";
export type PoState = {
  fields?: Partial<Record<PoField, string>>;
  error?: string;
};

const text = (form: FormData, key: string, max = 300) =>
  String(form.get(key) ?? "")
    .trim()
    .slice(0, max);
const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);

type ItemInput = {
  product_id: string;
  price: number;
  quota_per_date: number | null;
  sort: number;
};

export async function savePo(
  poId: string | null,
  _prev: PoState,
  form: FormData,
): Promise<PoState> {
  const { supabase, store } = await requireOwner();
  if (!store) return { error: "Toko tidak ditemukan." };

  const fields: PoState["fields"] = {};
  const title = text(form, "title", 80);
  const mode: "fixed" | "range" =
    text(form, "date_mode") === "range" ? "range" : "fixed";
  const fixedDate = text(form, "fixed_date", 10);
  const rangeStart = text(form, "range_start", 10);
  const rangeEnd = text(form, "range_end", 10);
  const closesAt = localDateTimeToUtc(
    text(form, "closes_at", 16),
    store.timezone,
  );
  const allowPickup = form.get("allow_pickup") === "on";
  const allowDelivery = form.get("allow_delivery") === "on";
  const status =
    (["draft", "open", "closed"] as const).find(
      (s) => s === text(form, "status"),
    ) ?? "draft";

  if (!title) fields.title = "Isi nama PO.";
  if (mode === "fixed" && !isDate(fixedDate))
    fields.dates = "Pilih tanggal kirim.";
  if (mode === "range" && (!isDate(rangeStart) || !isDate(rangeEnd)))
    fields.dates = "Isi tanggal mulai dan selesai.";
  if (
    mode === "range" &&
    isDate(rangeStart) &&
    isDate(rangeEnd) &&
    rangeEnd < rangeStart
  ) {
    fields.dates = "Tanggal selesai tidak boleh sebelum tanggal mulai.";
  }
  if (!closesAt) fields.closes_at = "Isi batas tutup pesanan.";
  if (!allowPickup && !allowDelivery)
    fields.fulfillment = "Pilih minimal satu: ambil sendiri atau diantar.";

  let items: ItemInput[] = [];
  try {
    items = (JSON.parse(text(form, "items", 20000)) as ItemInput[]).map(
      (i, index) => ({
        product_id: String(i.product_id),
        price: Math.max(0, Math.floor(Number(i.price) || 0)),
        quota_per_date: i.quota_per_date
          ? Math.max(1, Math.floor(Number(i.quota_per_date)))
          : null,
        sort: index,
      }),
    );
  } catch {}
  if (status !== "draft" && items.length === 0)
    fields.items = "Pilih minimal satu menu sebelum PO dibuka.";
  if (Object.keys(fields).length > 0) return { fields };

  const blocked = text(form, "blocked_dates", 2000)
    .split(",")
    .map((d) => d.trim())
    .filter(isDate);
  const record = {
    title,
    description: text(form, "description", 500) || null,
    status,
    closes_at: closesAt!,
    date_mode: mode,
    fixed_date: mode === "fixed" ? fixedDate : null,
    range_start: mode === "range" ? rangeStart : null,
    range_end: mode === "range" ? rangeEnd : null,
    min_lead_days: Math.min(
      60,
      Math.max(0, Number(text(form, "min_lead_days", 3)) || 0),
    ),
    blocked_dates: mode === "range" ? blocked : [],
    allow_pickup: allowPickup,
    allow_delivery: allowDelivery,
    pickup_address: text(form, "pickup_address", 300) || null,
    pickup_maps_url: text(form, "pickup_maps_url", 500) || null,
    pickup_time_note: text(form, "pickup_time_note", 200) || null,
  };

  let id = poId;
  if (id) {
    const { data, error } = await supabase
      .from("pre_orders")
      .update(record)
      .eq("id", id)
      .eq("store_id", store.id)
      .select("id")
      .maybeSingle();
    if (error || !data) return { error: "PO belum tersimpan. Coba lagi." };
  } else {
    const { data, error } = await supabase
      .from("pre_orders")
      .insert({ ...record, store_id: store.id })
      .select("id")
      .single();
    if (error || !data) return { error: "PO belum tersimpan. Coba lagi." };
    id = data.id;
  }

  const { error: itemsError } = await supabase.rpc("save_po_items", {
    p_pre_order_id: id,
    p_items: items,
  });
  if (itemsError) {
    return {
      error: itemsError.message.startsWith("Menu sudah dipesan")
        ? `${itemsError.message}. PO lain sudah tersimpan.`
        : "Data PO tersimpan, tapi daftar menu belum. Coba simpan lagi.",
    };
  }
  redirect("/dashboard/po");
}
