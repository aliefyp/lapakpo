"use server";

import { refresh } from "next/cache";
import { createAdminClient } from "@/lib/supabase/public";
import { deviceLabel, testPush } from "@/lib/domain/push";
import { requireOwner } from "@/lib/owner";
import { notifyStore, pushConfigured } from "@/lib/push";

export type PushResult = { ok: boolean; message: string };

export type SubscriptionInput = {
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent: string;
};

const BASE64URL = /^[A-Za-z0-9_-]+={0,2}$/;

/** Simpan langganan perangkat ini. Mengganti baris lama dengan endpoint yang sama. */
export async function saveSubscription(
  input: SubscriptionInput,
): Promise<PushResult> {
  if (!pushConfigured())
    return { ok: false, message: "Notifikasi belum dinyalakan di server." };
  const { supabase, user, store } = await requireOwner();
  if (!store) return { ok: false, message: "Toko tidak ditemukan." };

  const { endpoint, p256dh, auth } = input;
  if (
    typeof endpoint !== "string" ||
    !endpoint.startsWith("https://") ||
    endpoint.length > 1000 ||
    typeof p256dh !== "string" ||
    !BASE64URL.test(p256dh) ||
    p256dh.length > 200 ||
    typeof auth !== "string" ||
    !BASE64URL.test(auth) ||
    auth.length > 100
  )
    return { ok: false, message: "Data perangkat tidak valid." };

  // Browser yang sama bisa pernah dipakai akun lain; lepaskan dulu supaya tidak bentrok.
  await createAdminClient()
    .from("push_subscriptions")
    .delete()
    .eq("endpoint", endpoint);
  const { error } = await supabase.from("push_subscriptions").insert({
    store_id: store.id,
    user_id: user.id,
    endpoint,
    p256dh,
    auth,
    device_label: deviceLabel(String(input.userAgent ?? "")).slice(0, 80),
  });
  if (error) {
    if (error.code === "23514")
      return {
        ok: false,
        message: "Terlalu banyak perangkat. Hapus yang tidak dipakai di Toko.",
      };
    console.error("saveSubscription failed", error);
    return { ok: false, message: "Gagal menyimpan. Coba lagi." };
  }
  refresh();
  return { ok: true, message: "Notifikasi pesanan baru aktif." };
}

/** Lepas langganan berdasarkan endpoint (tombol Matikan di perangkat ini). */
export async function removeSubscription(
  endpoint: string,
): Promise<PushResult> {
  const { supabase } = await requireOwner();
  const { error } = await supabase
    .from("push_subscriptions")
    .delete()
    .eq("endpoint", String(endpoint));
  if (error) return { ok: false, message: "Gagal mematikan. Coba lagi." };
  refresh();
  return { ok: true, message: "Notifikasi dimatikan di perangkat ini." };
}

/** Hapus perangkat lain dari daftar (tombol Hapus). */
export async function removeDevice(id: string): Promise<PushResult> {
  const { supabase } = await requireOwner();
  const { error } = await supabase
    .from("push_subscriptions")
    .delete()
    .eq("id", String(id));
  if (error) return { ok: false, message: "Gagal menghapus. Coba lagi." };
  refresh();
  return { ok: true, message: "Perangkat dihapus." };
}

/** Kirim notifikasi uji ke semua perangkat toko. */
export async function sendTestPush(): Promise<PushResult> {
  if (!pushConfigured())
    return { ok: false, message: "Notifikasi belum dinyalakan di server." };
  const { store } = await requireOwner();
  if (!store) return { ok: false, message: "Toko tidak ditemukan." };
  const result = await notifyStore(store.id, testPush());
  if (!result || result.sent === 0)
    return {
      ok: false,
      message: "Belum ada perangkat yang bisa dikirimi. Aktifkan dulu.",
    };
  refresh();
  return {
    ok: true,
    message:
      result.sent === 1
        ? "Tes terkirim ke 1 perangkat."
        : `Tes terkirim ke ${result.sent} perangkat.`,
  };
}
