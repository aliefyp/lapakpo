"use server";

import { refresh } from "next/cache";
import { requireOwner } from "@/lib/owner";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/domain/status";

export async function setOrderStatus(orderId: string, status: OrderStatus) {
  if (!(status in ORDER_STATUS_LABEL)) return;
  const { supabase, store } = await requireOwner();
  if (!store) return;
  // RLS memastikan owner hanya bisa mengubah pesanan tokonya.
  await supabase
    .from("orders")
    .update({ status })
    .eq("id", orderId)
    .eq("store_id", store.id);
  refresh();
}
