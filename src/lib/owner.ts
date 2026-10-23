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
export type OwnerClient = Owner["supabase"];

export type DashboardOrder = KitchenOrder & {
  id: string;
  pre_order_id: string;
};

export type DashboardPo = {
  id: string;
  title: string;
  status: "draft" | "open" | "closed";
  closes_at: string;
  delivery_date: string;
};

/**
 * Dashboard Pesanan berpusat pada PO: setiap PO punya satu tanggal kirim, jadi rekap produksi
 * dan daftar antar dihitung per PO. Default: PO dengan tanggal kirim terdekat mulai hari ini.
 */
export async function getDashboard(
  { supabase, store }: { supabase: Owner["supabase"]; store: OwnerStore },
  filter: { poId?: string; date?: string },
) {
  const today = localToday(store.timezone);
  const { data } = await supabase
    .from("pre_orders")
    .select("id, title, status, closes_at, delivery_date, orders(count)")
    .eq("store_id", store.id)
    .order("delivery_date")
    .order("created_at");
  // Draf tanpa pesanan belum relevan untuk dapur.
  const all = (data ?? []).filter(
    (po) => po.status !== "draft" || (po.orders?.[0]?.count ?? 0) > 0,
  );

  const po =
    all.find((p) => p.id === filter.poId) ??
    // Tautan lama memakai ?tanggal=.
    all.find((p) => p.delivery_date === filter.date) ??
    all.find((p) => p.delivery_date >= today) ??
    all.at(-1) ??
    null;
  // Chip: PO seminggu terakhir dan sesudahnya, plus PO yang dipilih.
  const preOrders: DashboardPo[] = all
    .filter((p) => p.delivery_date >= addDays(today, -7) || p.id === po?.id)
    .map((p) => ({
      id: p.id,
      title: p.title,
      status: p.status,
      closes_at: p.closes_at,
      delivery_date: p.delivery_date,
    }));

  let orders: DashboardOrder[] = [];
  if (po) {
    const { data: rows } = await supabase
      .from("orders")
      .select(
        "id, pre_order_id, code, customer_name, customer_wa, fulfillment, address, address_note, time_note, notes, status, payment_status, paid_amount, shipping_fee, discount, created_at, order_items(product_name, price, qty)",
      )
      .eq("store_id", store.id)
      .eq("pre_order_id", po.id)
      .order("created_at");
    orders = (rows ?? []).map(({ order_items, ...o }) => ({
      ...o,
      items: order_items,
    }));
  }

  return {
    today,
    po: preOrders.find((p) => p.id === po?.id) ?? null,
    preOrders,
    orders,
  };
}

export type EditorMenuItem = {
  id: string;
  name: string;
  price: number;
  remaining: number | null;
};

/** Menu PO untuk editor owner, dengan sisa kuota tanpa menghitung pesanan yang sedang diubah. */
export async function getEditorMenu(
  supabase: Owner["supabase"],
  poId: string,
  excludeOrderId?: string,
): Promise<EditorMenuItem[]> {
  const [{ data: items }, { data: usage }, { data: own }] = await Promise.all([
    supabase
      .from("po_items")
      .select("id, price, quota, sort, products(name)")
      .eq("pre_order_id", poId)
      .order("sort"),
    supabase.rpc("po_item_usage", { p_pre_order_id: poId }),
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
      item.quota === null
        ? null
        : Math.max(item.quota - Math.max(used.get(item.id) ?? 0, 0), 0),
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
