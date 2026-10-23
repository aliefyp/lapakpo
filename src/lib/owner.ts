import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createSessionClient } from "@/lib/supabase/server";
import { addDays, localToday } from "@/lib/domain/schedule";
import type { KitchenOrder } from "@/lib/domain/kitchen";

/** Sesi owner dan tokonya. Mengarahkan ke /masuk bila belum masuk. */
export async function requireOwner() {
  // Sesi selalu dibaca saat request; Supabase memakai waktu saat ini untuk memeriksa token.
  await connection();
  const supabase = await createSessionClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");
  const { data: store } = await supabase
    .from("stores")
    .select("*")
    .eq("owner_id", user.id)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  return { supabase, user, store };
}

type Owner = Awaited<ReturnType<typeof requireOwner>>;
export type OwnerStore = NonNullable<Owner["store"]>;

export type DashboardOrder = KitchenOrder & {
  id: string;
  pre_order_id: string;
  po_title: string;
};

export async function getDashboard(
  { supabase, store }: { supabase: Owner["supabase"]; store: OwnerStore },
  filter: { date?: string; poId?: string },
) {
  const today = localToday(store.timezone);
  const [{ data: preOrders }, { data: dateRows }] = await Promise.all([
    supabase
      .from("pre_orders")
      .select("id, title, status")
      .eq("store_id", store.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("orders")
      .select("delivery_date")
      .eq("store_id", store.id)
      .neq("status", "batal")
      .gte("delivery_date", addDays(today, -7))
      .order("delivery_date"),
  ]);

  const dates = [...new Set((dateRows ?? []).map((r) => r.delivery_date))];
  const date =
    filter.date && /^\d{4}-\d{2}-\d{2}$/.test(filter.date)
      ? filter.date
      : (dates.find((d) => d >= today) ?? dates.at(-1) ?? addDays(today, 1));
  if (!dates.includes(date)) dates.push(date);
  dates.sort();

  const poId = preOrders?.some((po) => po.id === filter.poId)
    ? filter.poId
    : undefined;
  let query = supabase
    .from("orders")
    .select(
      "id, pre_order_id, code, customer_name, customer_wa, fulfillment, address, address_note, time_note, notes, status, payment_status, paid_amount, shipping_fee, discount, created_at, order_items(product_name, price, qty), pre_orders(title)",
    )
    .eq("store_id", store.id)
    .eq("delivery_date", date)
    .order("created_at");
  if (poId) query = query.eq("pre_order_id", poId);
  const { data: rows } = await query;

  const orders: DashboardOrder[] = (rows ?? []).map(
    ({ order_items, pre_orders, ...o }) => ({
      ...o,
      items: order_items,
      po_title: pre_orders?.title ?? "",
    }),
  );

  return { today, date, dates, poId, preOrders: preOrders ?? [], orders };
}

export type EditorMenuItem = {
  id: string;
  name: string;
  price: number;
  remaining: number | null;
};

/**
 * Menu PO untuk editor owner. Sisa kuota dihitung untuk tanggal kirim tersebut,
 * tanpa menghitung pesanan yang sedang diubah.
 */
export async function getEditorMenu(
  supabase: Owner["supabase"],
  poId: string,
  date: string,
  excludeOrderId?: string,
): Promise<EditorMenuItem[]> {
  const [{ data: items }, { data: usage }, { data: own }] = await Promise.all([
    supabase
      .from("po_items")
      .select("id, price, quota_per_date, sort, products(name)")
      .eq("pre_order_id", poId)
      .order("sort"),
    supabase.rpc("po_item_usage", {
      p_pre_order_id: poId,
      p_delivery_date: date,
    }),
    excludeOrderId
      ? supabase
          .from("order_items")
          .select("po_item_id, qty")
          .eq("order_id", excludeOrderId)
      : Promise.resolve({ data: [] as { po_item_id: string; qty: number }[] }),
  ]);
  const used = new Map((usage ?? []).map((u) => [u.po_item_id, u.used]));
  for (const line of own ?? [])
    used.set(line.po_item_id, (used.get(line.po_item_id) ?? 0) - line.qty);
  return (items ?? []).map((item) => ({
    id: item.id,
    name: item.products?.name ?? "",
    price: item.price,
    remaining:
      item.quota_per_date === null
        ? null
        : Math.max(
            item.quota_per_date - Math.max(used.get(item.id) ?? 0, 0),
            0,
          ),
  }));
}

export async function getOrderForEdit(
  supabase: Owner["supabase"],
  storeId: string,
  orderId: string,
) {
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) return null;
  const { data } = await supabase
    .from("orders")
    .select(
      "*, order_items(po_item_id, product_name, price, qty), pre_orders(title)",
    )
    .eq("id", orderId)
    .eq("store_id", storeId)
    .maybeSingle();
  return data;
}
