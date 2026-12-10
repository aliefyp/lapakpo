import "server-only";
import { timingSafeEqual } from "node:crypto";
import { createAdminClient, storagePublicUrl } from "@/lib/supabase/public";
import { parseAddons } from "@/lib/domain/addons";

function sameToken(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Pesanan untuk halaman pemesan; hanya dikembalikan bila token di link cocok. */
export async function getOrderForCustomer(
  slug: string,
  code: string,
  token: string,
) {
  if (!/^[2-9A-Z]{5}$/.test(code) || !token) return null;
  const { data } = await createAdminClient()
    .from("orders")
    .select(
      "*, order_items(id, product_name, price, qty, addons), pre_orders(title, pickup_address, pickup_maps_url, pickup_lat, pickup_lng, pickup_time_note, shipping_mode), stores!inner(id, slug, name, wa_number, theme_key, logo_path, timezone, description, pickup_address, pickup_maps_url, pickup_lat, pickup_lng, payment_info, payment_qris_path, payment_qris_payload, plan, owner_id, onboarded_at, created_at, updated_at)",
    )
    .eq("stores.slug", slug)
    .eq("code", code)
    .maybeSingle();
  if (!data || !sameToken(data.access_token, token)) return null;
  const { stores: store, pre_orders: po, order_items: rows, ...order } = data;
  return {
    order,
    items: rows.map((row) => ({ ...row, addons: parseAddons(row.addons) })),
    po: po!,
    store: {
      ...store,
      // Pesanan hanya ada di toko yang sudah publik, jadi nomornya pasti terisi.
      wa_number: store.wa_number ?? "",
      logoUrl: storagePublicUrl(store.logo_path),
      qrisUrl: storagePublicUrl(store.payment_qris_path),
    },
  };
}
