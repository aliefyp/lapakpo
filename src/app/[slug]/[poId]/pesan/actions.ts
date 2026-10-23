"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/public";
import { normalizeWa } from "@/lib/domain/whatsapp";
import { createRateLimiter } from "@/lib/rate-limit";
import { getPreOrder, getStore } from "@/lib/storefront";

export type CheckoutField = "name" | "wa" | "fulfillment" | "address";

export type CheckoutState =
  | { status: "idle" }
  | { status: "invalid"; fields: Partial<Record<CheckoutField, string>> }
  | {
      status: "rejected";
      error:
        | "po_closed"
        | "po_not_found"
        | "invalid_date"
        | "invalid_items"
        | "quota_exceeded"
        | "rate_limited"
        | "server_error";
      items?: { po_item_id: string; product_name: string; remaining: number }[];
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
  const fields: Partial<Record<CheckoutField, string>> = {};
  if (!name) fields.name = "Isi nama pemesan.";
  if (!wa) fields.wa = "Nomor WhatsApp belum benar. Contoh: 0812 3456 7890.";
  if (fulfillment !== "pickup" && fulfillment !== "delivery") {
    fields.fulfillment = "Pilih ambil sendiri atau diantar.";
  }
  if (fulfillment === "delivery" && !address)
    fields.address = "Isi alamat pengantaran.";
  if (Object.keys(fields).length > 0) return { status: "invalid", fields };

  let items: { po_item_id: string; qty: number }[];
  try {
    const parsed = JSON.parse(text(form, "items", 5000)) as Record<
      string,
      number
    >;
    items = Object.entries(parsed).map(([po_item_id, qty]) => ({
      po_item_id,
      qty: Number(qty),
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
    p_delivery_date: text(form, "date", 10),
    p_customer_name: name,
    p_customer_wa: wa!,
    p_fulfillment: fulfillment as "pickup" | "delivery",
    p_address: address,
    p_address_note: text(form, "address_note", 200),
    p_time_note: text(form, "time_note", 100),
    p_notes: text(form, "notes", 500),
    p_items: items,
    p_idempotency_key: /^[0-9a-f-]{36}$/i.test(idempotencyKey)
      ? idempotencyKey
      : crypto.randomUUID(),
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
        }[];
      };
  if (!result.ok) {
    if (result.error === "address_required")
      return {
        status: "invalid",
        fields: { address: "Isi alamat pengantaran." },
      };
    if (result.error === "fulfillment_not_allowed") {
      return {
        status: "invalid",
        fields: { fulfillment: "Cara terima ini tidak tersedia untuk PO ini." },
      };
    }
    const known = [
      "po_closed",
      "po_not_found",
      "invalid_date",
      "invalid_items",
      "quota_exceeded",
    ] as const;
    const code = known.find((k) => k === result.error) ?? "server_error";
    return { status: "rejected", error: code, items: result.items };
  }

  redirect(
    `/${context.slug}/pesanan/${result.code}?t=${result.access_token}&baru=1`,
  );
}
