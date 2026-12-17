import "server-only";
import { rowPoint } from "@/lib/domain/location";
import { addDays, localToday, utcToLocalDateTime } from "@/lib/domain/schedule";
import type { OwnerStore, OwnerClient } from "@/lib/owner";
import type { PoFormInitial } from "@/components/owner/po-form";
import type { Database } from "@/lib/supabase/database.types";

type PreOrder = Database["public"]["Tables"]["pre_orders"]["Row"];

/** Nilai awal form PO: dari PO yang ada, atau default PO baru (kirim lusa, tutup besok 20.00). */
export function poFormInitial(
  store: OwnerStore,
  po?: PreOrder & {
    po_items: {
      product_id: string;
      price: number;
      quota: number | null;
      sort: number;
      po_item_costs: { hpp: number } | null;
    }[];
  },
): PoFormInitial {
  if (po) {
    return {
      title: po.title,
      description: po.description ?? "",
      banner_path: po.banner_path,
      status: po.status,
      delivery_dates: po.delivery_dates,
      closes_at: utcToLocalDateTime(po.closes_at, store.timezone),
      allow_pickup: po.allow_pickup,
      allow_delivery: po.allow_delivery,
      shipping_mode: po.shipping_mode,
      shipping_flat_fee: po.shipping_flat_fee,
      pickup_address: po.pickup_address ?? "",
      pickup_maps_url: po.pickup_maps_url ?? "",
      pickup_point: rowPoint(po, "pickup"),
      pickup_time_note: po.pickup_time_note ?? "",
      items: [...po.po_items]
        .sort((a, b) => a.sort - b.sort)
        .map((i) => ({
          product_id: i.product_id,
          price: i.price,
          quota: i.quota,
          hpp: i.po_item_costs?.hpp ?? null,
        })),
    };
  }
  const today = localToday(store.timezone);
  return {
    title: "",
    description: "",
    banner_path: null,
    status: "draft",
    delivery_dates: [addDays(today, 2)],
    closes_at: `${addDays(today, 1)}T20:00`,
    allow_pickup: true,
    allow_delivery: true,
    // Default tetap dinamis supaya tidak ada PO yang tak sengaja gratis ongkir.
    shipping_mode: "dinamis",
    shipping_flat_fee: 0,
    pickup_address: "",
    pickup_maps_url: "",
    pickup_point: null,
    pickup_time_note: "",
    items: [],
  };
}

/**
 * PO lain di toko ini yang masih menerima pesanan. Toko ber-izin banyak PO tidak punya batasan
 * ini, jadi tidak ada yang memblokir status "Buka".
 */
export async function getOtherOpenPo(
  supabase: OwnerClient,
  storeId: string,
  multiPo: boolean,
  excludeId?: string,
): Promise<{ id: string; title: string } | null> {
  if (multiPo) return null;
  let query = supabase
    .from("pre_orders")
    .select("id, title")
    .eq("store_id", storeId)
    .eq("status", "open")
    .gt("closes_at", new Date().toISOString());
  if (excludeId) query = query.neq("id", excludeId);
  const { data } = await query.maybeSingle();
  return data;
}
