"use server";

import { refresh } from "next/cache";
import { requireOwner } from "@/lib/owner";
import { nextStatus } from "@/lib/domain/kitchen";
import {
  ORDER_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
  type OrderStatus,
  type PaymentStatusKey,
} from "@/lib/domain/status";

export type StatusResult = { ok: boolean };

export async function setOrderStatus(
  orderId: string,
  status: OrderStatus,
): Promise<StatusResult> {
  if (!(status in ORDER_STATUS_LABEL)) return { ok: false };
  const { supabase, store } = await requireOwner();
  if (!store) return { ok: false };
  // RLS memastikan owner hanya bisa mengubah pesanan tokonya.
  const { error } = await supabase
    .from("orders")
    .update({ status })
    .eq("id", orderId)
    .eq("store_id", store.id);
  refresh();
  return { ok: !error };
}

/**
 * Majukan beberapa pesanan sekaligus ke langkah berikutnya masing-masing (pesanan ambil sendiri
 * melewati "Dikirim"). Mengembalikan status sebelumnya agar bisa diurungkan.
 */
export async function advanceOrders(
  orderIds: string[],
): Promise<StatusResult & { previous: { id: string; status: OrderStatus }[] }> {
  const { supabase, store } = await requireOwner();
  if (!store || orderIds.length === 0) return { ok: false, previous: [] };
  const { data: rows, error } = await supabase
    .from("orders")
    .select("id, status, fulfillment")
    .eq("store_id", store.id)
    .in("id", orderIds.slice(0, 200));
  if (error || !rows) return { ok: false, previous: [] };

  const previous: { id: string; status: OrderStatus }[] = [];
  let ok = true;
  for (const row of rows) {
    const next = nextStatus(row.status, row.fulfillment);
    if (!next) continue;
    const { error: updateError } = await supabase
      .from("orders")
      .update({ status: next })
      .eq("id", row.id)
      .eq("store_id", store.id);
    if (updateError) ok = false;
    else previous.push({ id: row.id, status: row.status });
  }
  refresh();
  return { ok, previous };
}

/**
 * Ubah status beberapa pesanan ke satu status sekaligus (aksi massal tampilan tabel). Pesanan yang
 * sudah berstatus itu dilewati. Mengembalikan status sebelumnya agar bisa diurungkan.
 */
export async function setOrdersStatus(
  orderIds: string[],
  status: OrderStatus,
): Promise<StatusResult & { previous: { id: string; status: OrderStatus }[] }> {
  if (!(status in ORDER_STATUS_LABEL) || orderIds.length === 0)
    return { ok: false, previous: [] };
  const { supabase, store } = await requireOwner();
  if (!store) return { ok: false, previous: [] };
  const { data: rows, error } = await supabase
    .from("orders")
    .select("id, status")
    .eq("store_id", store.id)
    .in("id", orderIds.slice(0, 200));
  if (error || !rows) return { ok: false, previous: [] };
  const changed = rows.filter((row) => row.status !== status);
  if (changed.length === 0) return { ok: true, previous: [] };
  const { error: updateError } = await supabase
    .from("orders")
    .update({ status })
    .eq("store_id", store.id)
    .in(
      "id",
      changed.map((row) => row.id),
    );
  refresh();
  return {
    ok: !updateError,
    previous: updateError
      ? []
      : changed.map((row) => ({ id: row.id, status: row.status })),
  };
}

/**
 * Tandai beberapa pesanan lunas sekaligus. Pesanan batal atau yang sudah lunas dilewati. Metode
 * bayar tidak diubah. Mengembalikan pembayaran sebelumnya agar bisa diurungkan.
 */
export async function markOrdersPaid(
  orderIds: string[],
): Promise<StatusResult & { previous: ({ id: string } & Payment)[] }> {
  if (orderIds.length === 0) return { ok: false, previous: [] };
  const { supabase, store } = await requireOwner();
  if (!store) return { ok: false, previous: [] };
  const { data: rows, error } = await supabase
    .from("orders")
    .select("id, status, payment_status, paid_amount, payment_method")
    .eq("store_id", store.id)
    .in("id", orderIds.slice(0, 200));
  if (error || !rows) return { ok: false, previous: [] };
  const changed = rows.filter(
    (row) => row.status !== "batal" && row.payment_status !== "lunas",
  );
  if (changed.length === 0) return { ok: true, previous: [] };
  const { error: updateError } = await supabase
    .from("orders")
    .update({ payment_status: "lunas", paid_amount: 0 })
    .eq("store_id", store.id)
    .in(
      "id",
      changed.map((row) => row.id),
    );
  refresh();
  return {
    ok: !updateError,
    previous: updateError
      ? []
      : changed.map((row) => ({
          id: row.id,
          payment_status: row.payment_status,
          paid_amount: row.paid_amount,
          payment_method: row.payment_method,
        })),
  };
}

/** Kembalikan pembayaran beberapa pesanan (untuk "Urungkan" tandai lunas). */
export async function restorePayments(
  rows: ({ id: string } & Payment)[],
): Promise<StatusResult> {
  const { supabase, store } = await requireOwner();
  if (!store) return { ok: false };
  let ok = true;
  for (const row of rows.slice(0, 200)) {
    if (!(row.payment_status in PAYMENT_STATUS_LABEL)) continue;
    const { error } = await supabase
      .from("orders")
      .update({
        payment_status: row.payment_status,
        paid_amount: Math.max(Math.floor(Number(row.paid_amount) || 0), 0),
        payment_method:
          row.payment_method && row.payment_method in PAYMENT_METHOD_LABEL
            ? row.payment_method
            : null,
      })
      .eq("id", row.id)
      .eq("store_id", store.id);
    if (error) ok = false;
  }
  refresh();
  return { ok };
}

/** Kembalikan beberapa pesanan ke status masing-masing (untuk "Urungkan"). */
export async function restoreStatuses(
  rows: { id: string; status: OrderStatus }[],
): Promise<StatusResult> {
  const { supabase, store } = await requireOwner();
  if (!store) return { ok: false };
  let ok = true;
  for (const row of rows.slice(0, 200)) {
    if (!(row.status in ORDER_STATUS_LABEL)) continue;
    const { error } = await supabase
      .from("orders")
      .update({ status: row.status })
      .eq("id", row.id)
      .eq("store_id", store.id);
    if (error) ok = false;
  }
  refresh();
  return { ok };
}

export type Payment = {
  payment_status: PaymentStatusKey;
  paid_amount: number;
  payment_method: keyof typeof PAYMENT_METHOD_LABEL | null;
};

/**
 * Catat pembayaran langsung dari kartu pesanan. Aturannya sama dengan form ubah pesanan: jumlah
 * dibayar hanya disimpan untuk DP. Mengembalikan pembayaran sebelumnya agar bisa diurungkan.
 */
export async function setPayment(
  orderId: string,
  payment: Payment,
): Promise<StatusResult & { previous?: Payment }> {
  if (!(payment.payment_status in PAYMENT_STATUS_LABEL)) return { ok: false };
  const method =
    payment.payment_method && payment.payment_method in PAYMENT_METHOD_LABEL
      ? payment.payment_method
      : null;
  const paid =
    payment.payment_status === "dp"
      ? Math.min(Math.max(Math.floor(Number(payment.paid_amount) || 0), 0), 1e9)
      : 0;
  if (payment.payment_status === "dp" && paid === 0) return { ok: false };
  const { supabase, store } = await requireOwner();
  if (!store) return { ok: false };
  const { data: before } = await supabase
    .from("orders")
    .select("payment_status, paid_amount, payment_method")
    .eq("id", orderId)
    .eq("store_id", store.id)
    .maybeSingle();
  if (!before) return { ok: false };
  const { error } = await supabase
    .from("orders")
    .update({
      payment_status: payment.payment_status,
      paid_amount: paid,
      payment_method: method,
    })
    .eq("id", orderId)
    .eq("store_id", store.id);
  refresh();
  return { ok: !error, previous: before };
}

/**
 * Isi ongkir pesanan antar langsung dari kartu. Ongkir 0 berarti "belum diisi" di seluruh
 * dashboard, jadi yang disimpan harus lebih dari 0. Mengembalikan ongkir sebelumnya untuk Urungkan.
 */
export async function setShippingFee(
  orderId: string,
  fee: number,
  allowZero = false,
): Promise<StatusResult & { previous?: number }> {
  const value = Math.floor(Number(fee) || 0);
  if (value < 0 || value > 10_000_000 || (value === 0 && !allowZero))
    return { ok: false };
  const { supabase, store } = await requireOwner();
  if (!store) return { ok: false };
  const { data: before } = await supabase
    .from("orders")
    .select("shipping_fee, fulfillment")
    .eq("id", orderId)
    .eq("store_id", store.id)
    .maybeSingle();
  if (!before || before.fulfillment !== "delivery") return { ok: false };
  const { error } = await supabase
    .from("orders")
    .update({ shipping_fee: value })
    .eq("id", orderId)
    .eq("store_id", store.id);
  refresh();
  return { ok: !error, previous: before.shipping_fee };
}
