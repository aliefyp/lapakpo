"use server";

import { pointFromForm } from "@/lib/domain/location";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { createAdminClient } from "@/lib/supabase/public";
import { normalizeWa } from "@/lib/domain/whatsapp";
import { notifyNewOrder } from "@/lib/push";
import { createRateLimiter } from "@/lib/rate-limit";
import { getPreOrder, getStore } from "@/lib/storefront";

export type CheckoutField =
  "name" | "wa" | "delivery_date" | "fulfillment" | "address";

export type CheckoutState =
  | { status: "idle" }
  | { status: "invalid"; fields: Partial<Record<CheckoutField, string>> }
  | {
      status: "rejected";
      error:
        | "po_closed"
        | "po_not_found"
        | "invalid_items"
        | "quota_exceeded"
        | "addon_unavailable"
        | "rate_limited"
        | "server_error";
      items?: { po_item_id: string; product_name: string; remaining: number }[];
      /** Add-on yang dinonaktifkan atau dilepas sejak halaman dibuka. */
      addons?: {
        po_item_id: string;
        product_name: string;
        addon_id: string;
        addon_name: string;
      }[];
    };

// 5 pesanan per 10 menit per IP per toko.
const limiter = createRateLimiter({ limit: 5, windowMs: 10 * 60_000 });

const text = (form: FormData, key: string, max = 300) =>
  String(form.get(key) ?? "")
    .trim()
    .slice(0, max);

export async function placeOrder(
  context: { slug: string; poId: string },
  _prev: CheckoutState,
  form: FormData,
): Promise<CheckoutState> {
  // Jebakan bot: kolom tersembunyi yang tidak pernah diisi manusia.
  if (text(form, "website"))
    return { status: "rejected", error: "server_error" };

  const name = text(form, "name", 80);
  const wa = normalizeWa(text(form, "wa", 30));
  const fulfillment = text(form, "fulfillment");
  const address = text(form, "address", 500);
  const deliveryDate = text(form, "delivery_date", 10);
  // Titik opsional; nilai rusak diabaikan saja, alamat teks tetap jadi acuan.
  const addressPoint =
    fulfillment === "delivery" ? pointFromForm(form, "address") : null;
  const fields: Partial<Record<CheckoutField, string>> = {};
  if (!name) fields.name = "Isi nama pemesan.";
  if (!wa) fields.wa = "Nomor WhatsApp belum benar. Contoh: 0812 3456 7890.";
  if (fulfillment !== "pickup" && fulfillment !== "delivery") {
    fields.fulfillment = "Pilih ambil sendiri atau diantar.";
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deliveryDate))
    fields.delivery_date = "Pilih tanggal antar/ambil.";
  if (fulfillment === "delivery" && !address)
    fields.address = "Isi alamat pengantaran.";
  if (Object.keys(fields).length > 0) return { status: "invalid", fields };

  // [{ po_item_id, qty, addon_ids }] dari lines.ts; database memvalidasi isinya.
  let items: { po_item_id: string; qty: number; addon_ids: string[] }[];
  try {
    const parsed = JSON.parse(text(form, "items", 20000)) as unknown;
    if (!Array.isArray(parsed)) throw new Error("bukan daftar");
    items = parsed.slice(0, 100).map((line) => ({
      po_item_id: String(line?.po_item_id ?? ""),
      qty: Number(line?.qty),
      addon_ids: Array.isArray(line?.addon_ids)
        ? line.addon_ids.map(String).slice(0, 20)
        : [],
    }));
  } catch {
    return { status: "rejected", error: "invalid_items" };
  }

  const h = await headers();
  const ip =
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    "unknown";
  if (!limiter.take(`${ip}:${context.slug}`))
    return { status: "rejected", error: "rate_limited" };

  const store = await getStore(context.slug);
  if (!store || !(await getPreOrder(store.id, context.poId))) {
    return { status: "rejected", error: "po_not_found" };
  }

  const idempotencyKey = text(form, "idempotency_key", 36);
  const { data, error } = await createAdminClient().rpc("create_order", {
    p_pre_order_id: context.poId,
    p_customer_name: name,
    p_customer_wa: wa!,
    p_fulfillment: fulfillment as "pickup" | "delivery",
    p_address: address,
    p_address_note: text(form, "address_note", 200),
    p_address_lat: addressPoint?.lat,
    p_address_lng: addressPoint?.lng,
    p_time_note: text(form, "time_note", 100),
    p_notes: text(form, "notes", 500),
    p_items: items,
    p_idempotency_key: /^[0-9a-f-]{36}$/i.test(idempotencyKey)
      ? idempotencyKey
      : crypto.randomUUID(),
    p_delivery_date: deliveryDate,
  });
  if (error) {
    console.error("create_order failed", error);
    return { status: "rejected", error: "server_error" };
  }

  const result = data as
    | { ok: true; code: string; access_token: string }
    | {
        ok: false;
        error: string;
        items?: {
          po_item_id: string;
          product_name: string;
          remaining: number;
          addon_id: string;
          addon_name: string;
        }[];
      };
  if (!result.ok) {
    if (result.error === "address_required")
      return {
        status: "invalid",
        fields: { address: "Isi alamat pengantaran." },
      };
    if (result.error === "date_required" || result.error === "date_unavailable")
      return {
        status: "invalid",
        fields: {
          delivery_date:
            result.error === "date_required"
              ? "Pilih tanggal antar/ambil."
              : "Tanggal ini sudah tidak tersedia. Pilih tanggal lain.",
        },
      };
    if (result.error === "fulfillment_not_allowed") {
      return {
        status: "invalid",
        fields: { fulfillment: "Cara terima ini tidak tersedia untuk PO ini." },
      };
    }
    if (result.error === "addon_unavailable")
      return {
        status: "rejected",
        error: "addon_unavailable",
        addons: result.items,
      };
    const known = [
      "po_closed",
      "po_not_found",
      "invalid_items",
      "quota_exceeded",
    ] as const;
    const code = known.find((k) => k === result.error) ?? "server_error";
    return { status: "rejected", error: code, items: result.items };
  }

  // Push ke HP owner sesudah pemesan dialihkan; pesanan sudah tersimpan, jadi kegagalannya tidak penting.
  after(() => notifyNewOrder(store.id, result.code));
  redirect(
    `/${context.slug}/pesanan/${result.code}?t=${result.access_token}&baru=1`,
  );
}
