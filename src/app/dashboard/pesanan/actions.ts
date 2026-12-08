"use server";

import { pointColumns, pointFromForm } from "@/lib/domain/location";
import { redirect } from "next/navigation";
import { flash } from "@/lib/flash";
import { requireOwner } from "@/lib/owner";
import { normalizeWa } from "@/lib/domain/whatsapp";
import {
  ORDER_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
  type OrderStatus,
  type PaymentStatusKey,
} from "@/lib/domain/status";

export type EditorField =
  "name" | "wa" | "delivery_date" | "fulfillment" | "address" | "items" | "po";
export type EditorState = {
  fields?: Partial<Record<EditorField, string>>;
  error?: string;
};

const text = (form: FormData, key: string, max = 300) =>
  String(form.get(key) ?? "")
    .trim()
    .slice(0, max);

/** Trigger orders_delivery_date_from_po menolak tanggal yang bukan milik PO. */
const dateUnavailable = (
  error: { message?: string } | null,
): EditorState | null =>
  error?.message?.includes("delivery_date_unavailable")
    ? {
        fields: {
          delivery_date: "Tanggal ini tidak ada di PO. Pilih tanggal lain.",
        },
      }
    : null;

/** "10.000" atau "Rp 10.000" → 10000. Kosong → 0. */
const money = (form: FormData, key: string) => {
  const digits = text(form, key, 20).replace(/\D/g, "");
  return digits ? Math.min(Number(digits), 1_000_000_000) : 0;
};

function parse(form: FormData) {
  const fields: EditorState["fields"] = {};
  const name = text(form, "name", 80);
  const wa = normalizeWa(text(form, "wa", 30));
  const fulfillment = text(form, "fulfillment");
  const address = text(form, "address", 500);
  // Hanya dikirim bila PO punya beberapa tanggal; database memastikan tanggalnya milik PO.
  const deliveryDate = text(form, "delivery_date", 10);
  if (!name) fields.name = "Isi nama pemesan.";
  if (!wa) fields.wa = "Nomor WhatsApp belum benar. Contoh: 0812 3456 7890.";
  if (fulfillment !== "pickup" && fulfillment !== "delivery")
    fields.fulfillment = "Pilih ambil sendiri atau diantar.";
  if (fulfillment === "delivery" && !address)
    fields.address = "Isi alamat pengantaran.";

  // [{ po_item_id, qty, addon_ids }] dari lines.ts; database memeriksa add-on dan harganya.
  let items: { po_item_id: string; qty: number; addon_ids: string[] }[] = [];
  try {
    const raw = JSON.parse(text(form, "items", 20000)) as unknown;
    if (!Array.isArray(raw)) throw new Error("bukan daftar");
    items = raw
      .slice(0, 200)
      .map((line) => ({
        po_item_id: String(line?.po_item_id ?? ""),
        qty: Math.max(0, Math.floor(Number(line?.qty) || 0)),
        addon_ids: Array.isArray(line?.addon_ids)
          ? line.addon_ids.map(String).slice(0, 20)
          : [],
      }))
      .filter((i) => i.qty > 0);
  } catch {}
  if (items.length === 0)
    fields.items = "Pesanan harus berisi minimal satu menu.";

  const status = text(form, "status") as OrderStatus;
  const paymentStatus = text(form, "payment_status") as PaymentStatusKey;
  const method = text(form, "payment_method");

  const order = {
    customer_name: name,
    customer_wa: wa ?? "",
    fulfillment: fulfillment as "pickup" | "delivery",
    address: fulfillment === "delivery" ? address : null,
    address_note:
      fulfillment === "delivery"
        ? text(form, "address_note", 200) || null
        : null,
    ...pointColumns(
      "address",
      fulfillment === "delivery" ? pointFromForm(form, "address") : null,
    ),
    ...(/^\d{4}-\d{2}-\d{2}$/.test(deliveryDate)
      ? { delivery_date: deliveryDate }
      : {}),
    time_note: text(form, "time_note", 100) || null,
    notes: text(form, "notes", 500) || null,
    internal_note: text(form, "internal_note", 1000) || null,
    // Pesanan antar: kosong = belum diisi (NULL), 0 = gratis. Diambil sendiri selalu 0.
    shipping_fee:
      fulfillment !== "delivery"
        ? 0
        : text(form, "shipping_fee", 20).replace(/\D/g, "")
          ? money(form, "shipping_fee")
          : null,
    discount: money(form, "discount"),
    status: status in ORDER_STATUS_LABEL ? status : "baru",
    payment_status:
      paymentStatus in PAYMENT_STATUS_LABEL ? paymentStatus : "belum_bayar",
    paid_amount: paymentStatus === "dp" ? money(form, "paid_amount") : 0,
    payment_method:
      method in PAYMENT_METHOD_LABEL
        ? (method as keyof typeof PAYMENT_METHOD_LABEL)
        : null,
  };
  return { fields, order, items };
}

export async function updateOrder(
  orderId: string,
  _prev: EditorState,
  form: FormData,
): Promise<EditorState> {
  const { supabase, store } = await requireOwner();
  if (!store) return { error: "Toko tidak ditemukan." };
  const { fields, order, items } = parse(form);
  if (Object.keys(fields!).length > 0) return { fields };

  const { data: updated, error } = await supabase
    .from("orders")
    .update(order)
    .eq("id", orderId)
    .eq("store_id", store.id)
    .select("id, pre_order_id")
    .maybeSingle();
  if (dateUnavailable(error)) return dateUnavailable(error)!;
  if (error || !updated)
    return { error: "Perubahan belum tersimpan. Coba lagi." };

  const { error: itemsError } = await supabase.rpc("replace_order_items", {
    p_order_id: orderId,
    p_items: items,
  });
  if (itemsError)
    return {
      error:
        "Data pemesan tersimpan, tapi isi pesanan belum. Coba simpan lagi.",
    };

  await flash("Perubahan pesanan tersimpan.");
  redirect(`/dashboard/po/${updated.pre_order_id}`);
}

export async function createManualOrder(
  _prev: EditorState,
  form: FormData,
): Promise<EditorState> {
  const { supabase, store } = await requireOwner();
  if (!store) return { error: "Toko tidak ditemukan." };
  const { fields, order, items } = parse(form);
  const poId = text(form, "po", 36);
  const { data: po } = await supabase
    .from("pre_orders")
    .select("id")
    .eq(
      "id",
      /^[0-9a-f-]{36}$/i.test(poId)
        ? poId
        : "00000000-0000-0000-0000-000000000000",
    )
    .eq("store_id", store.id)
    .maybeSingle();
  if (!po) fields!.po = "Pilih Pre Order.";
  if (Object.keys(fields!).length > 0) return { fields };

  const { error } = await supabase.rpc("create_manual_order", {
    // Tanpa tanggal: database memakai tanggal pertama PO.
    p_order: { ...order, store_id: store.id, pre_order_id: po!.id },
    p_items: items,
  });
  if (dateUnavailable(error)) return dateUnavailable(error)!;
  if (error) return { error: "Pesanan belum tersimpan. Coba lagi." };

  await flash("Pesanan dibuat.");
  redirect(`/dashboard/po/${po!.id}`);
}
