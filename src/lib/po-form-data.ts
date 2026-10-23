import "server-only";
import { addDays, localToday, utcToLocalDateTime } from "@/lib/domain/schedule";
import type { OwnerStore } from "@/lib/owner";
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
      quota_per_date: number | null;
      sort: number;
    }[];
  },
): PoFormInitial {
  if (po) {
    return {
      title: po.title,
      description: po.description ?? "",
      status: po.status,
      date_mode: po.date_mode,
      fixed_date: po.fixed_date ?? "",
      range_start: po.range_start ?? "",
      range_end: po.range_end ?? "",
      min_lead_days: po.min_lead_days,
      blocked_dates: po.blocked_dates,
      closes_at: utcToLocalDateTime(po.closes_at, store.timezone),
      allow_pickup: po.allow_pickup,
      allow_delivery: po.allow_delivery,
      pickup_address: po.pickup_address ?? "",
      pickup_maps_url: po.pickup_maps_url ?? "",
      pickup_time_note: po.pickup_time_note ?? "",
      items: [...po.po_items]
        .sort((a, b) => a.sort - b.sort)
        .map((i) => ({
          product_id: i.product_id,
          price: i.price,
          quota_per_date: i.quota_per_date,
        })),
    };
  }
  const today = localToday(store.timezone);
  return {
    title: "",
    description: "",
    status: "draft",
    date_mode: "fixed",
    fixed_date: addDays(today, 2),
    range_start: addDays(today, 1),
    range_end: addDays(today, 14),
    min_lead_days: 1,
    blocked_dates: [],
    closes_at: `${addDays(today, 1)}T20:00`,
    allow_pickup: true,
    allow_delivery: true,
    pickup_address: "",
    pickup_maps_url: "",
    pickup_time_note: "",
    items: [],
  };
}
