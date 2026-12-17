"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { flash } from "@/lib/flash";
import { requireOwner } from "@/lib/owner";
import { localDateTimeToUtc } from "@/lib/domain/schedule";
import { pointColumns, pointFromForm } from "@/lib/domain/location";

export type PoField =
  "title" | "dates" | "closes_at" | "fulfillment" | "items" | "status";
export type PoState = {
  fields?: Partial<Record<PoField, string>>;
  error?: string;
};

const text = (form: FormData, key: string, max = 300) =>
  String(form.get(key) ?? "")
    .trim()
    .slice(0, max);
const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);
/** Sama dengan batas pre_orders_delivery_dates_count di database. */
const MAX_DATES = 14;

/** Trigger pre_order_move_orders menolak menghapus tanggal yang sudah dipilih pesanan aktif. */
const dateInUse = (error: { message?: string } | null): PoState | null =>
  error?.message?.includes("delivery_date_in_use")
    ? {
        fields: {
          dates:
            "Ada pesanan yang sudah memilih tanggal yang dihapus. Biarkan tanggal itu, atau pindahkan pesanannya ke tanggal lain dulu.",
        },
      }
    : null;

type ItemInput = {
  product_id: string;
  price: number;
  quota: number | null;
  hpp: number | null;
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
  // Satu tanggal: semua pesanan di tanggal itu. Beberapa: pemesan memilih salah satunya.
  const deliveryDates = [
    ...new Set(
      form
        .getAll("delivery_dates")
        .map((v) => String(v).trim().slice(0, 10))
        .filter(isDate),
    ),
  ].sort();
  const closesAt = localDateTimeToUtc(
    text(form, "closes_at", 16),
    store.timezone,
  );
  const allowPickup = form.get("allow_pickup") === "on";
  const allowDelivery = form.get("allow_delivery") === "on";
  const shippingMode =
    form.get("shipping_mode") === "flat"
      ? ("flat" as const)
      : ("dinamis" as const);
  const status =
    (["draft", "open", "closed"] as const).find(
      (s) => s === text(form, "status"),
    ) ?? "draft";

  if (!title) fields.title = "Isi nama PO.";
  if (deliveryDates.length === 0) fields.dates = "Pilih tanggal kirim.";
  else if (deliveryDates.length > MAX_DATES)
    fields.dates = `Maksimal ${MAX_DATES} tanggal kirim per PO.`;
  if (!closesAt) fields.closes_at = "Isi batas tutup pesanan.";
  if (!allowPickup && !allowDelivery)
    fields.fulfillment = "Pilih minimal satu: ambil sendiri atau diantar.";

  let items: ItemInput[] = [];
  try {
    items = (JSON.parse(text(form, "items", 20000)) as ItemInput[]).map(
      (i, index) => ({
        product_id: String(i.product_id),
        price: Math.max(0, Math.floor(Number(i.price) || 0)),
        quota: i.quota ? Math.max(1, Math.floor(Number(i.quota))) : null,
        hpp:
          typeof i.hpp === "number" && Number.isFinite(i.hpp)
            ? Math.min(Math.max(0, Math.floor(i.hpp)), 1_000_000_000)
            : null,
        sort: index,
      }),
    );
  } catch {}
  if (status !== "draft" && items.length === 0)
    fields.items = "Pilih minimal satu menu sebelum PO dibuka.";
  if (Object.keys(fields).length > 0) return { fields };

  const pickupPoint = pointFromForm(form, "pickup");
  const banner = text(form, "banner_path", 300);
  const record = {
    title,
    description: text(form, "description", 500) || null,
    // Hanya terima gambar dari folder toko sendiri.
    banner_path: banner.startsWith(`toko/${store.id}/`) ? banner : null,
    status,
    closes_at: closesAt!,
    delivery_date: deliveryDates[0],
    delivery_dates: deliveryDates,
    allow_pickup: allowPickup,
    allow_delivery: allowDelivery,
    shipping_mode: shippingMode,
    // Kosong = gratis ongkir; hanya berarti untuk mode flat.
    shipping_flat_fee:
      shippingMode === "flat"
        ? Math.min(
            Number(text(form, "shipping_flat_fee", 20).replace(/\D/g, "") || 0),
            10_000_000,
          )
        : 0,
    pickup_address: text(form, "pickup_address", 300) || null,
    ...pointColumns("pickup", pickupPoint),
    // Titik menggantikan link Google Maps lama.
    pickup_maps_url: pickupPoint
      ? null
      : text(form, "pickup_maps_url", 500) || null,
    pickup_time_note: text(form, "pickup_time_note", 200) || null,
  };

  // Satu toko hanya boleh punya satu PO yang dibuka (indeks unik di database).
  const openConflict = async (error: { code?: string } | null) => {
    if (error?.code !== "23505") return null;
    const { data: other } = await supabase
      .from("pre_orders")
      .select("title")
      .eq("store_id", store.id)
      .eq("status", "open")
      .neq("id", poId ?? "00000000-0000-0000-0000-000000000000")
      .maybeSingle();
    return {
      fields: {
        status: `${other ? `"${other.title}"` : "PO lain"} masih dibuka. Tutup PO itu dulu, atau simpan PO ini sebagai draf.`,
      },
    } satisfies PoState;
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
    const conflict = (await openConflict(error)) ?? dateInUse(error);
    if (conflict) return conflict;
    if (error || !data) return { error: "PO belum tersimpan. Coba lagi." };
  } else {
    const { data, error } = await supabase
      .from("pre_orders")
      .insert({ ...record, store_id: store.id })
      .select("id")
      .single();
    const conflict = await openConflict(error);
    if (conflict) return conflict;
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
  await flash("PO tersimpan.");
  redirect("/dashboard/po");
}

/**
 * Membuka PO yang masih draf dengan satu ketukan dari halaman detailnya. Aturannya sama dengan
 * form: perlu minimal satu menu, dan satu toko hanya boleh punya satu PO yang dibuka. Batas tutup
 * yang sudah lewat ditolak karena PO langsung tampak "Lewat batas" dan tidak bisa dipesan.
 */
export async function openPreOrder(
  poId: string,
): Promise<{ ok: boolean; message: string }> {
  const { supabase, store } = await requireOwner();
  if (!store) return { ok: false, message: "Toko tidak ditemukan." };

  const { data: po } = await supabase
    .from("pre_orders")
    .select("status, closes_at, po_items(count)")
    .eq("id", poId)
    .eq("store_id", store.id)
    .maybeSingle();
  if (!po) return { ok: false, message: "PO tidak ditemukan." };
  if (po.status !== "draft") {
    refresh();
    return { ok: false, message: "PO ini sudah tidak berstatus draf." };
  }
  if ((po.po_items?.[0]?.count ?? 0) === 0)
    return {
      ok: false,
      message: "Pilih minimal satu menu lewat Ubah sebelum PO dibuka.",
    };
  if (new Date(po.closes_at).getTime() <= Date.now())
    return {
      ok: false,
      message: "Batas tutup sudah lewat. Ubah batas tutupnya dulu lewat Ubah.",
    };

  const { error } = await supabase
    .from("pre_orders")
    .update({ status: "open" })
    .eq("id", poId)
    .eq("store_id", store.id);
  if (error?.code === "23505") {
    const { data: other } = await supabase
      .from("pre_orders")
      .select("title")
      .eq("store_id", store.id)
      .eq("status", "open")
      .maybeSingle();
    return {
      ok: false,
      message: `${other ? `"${other.title}"` : "PO lain"} masih dibuka. Tutup PO itu dulu.`,
    };
  }
  if (error)
    return {
      ok: false,
      message: "PO belum dibuka. Periksa sinyal, lalu coba lagi.",
    };
  refresh();
  return {
    ok: true,
    message: "PO dibuka. Pemesan sudah bisa memesan lewat link toko.",
  };
}
