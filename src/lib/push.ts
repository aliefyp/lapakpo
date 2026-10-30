import "server-only";
import webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/public";
import { orderPush, type PushPayload } from "@/lib/domain/push";
import { dispatchPush } from "@/lib/push-dispatch";

/** Tanpa ketiga env ini push nonaktif diam-diam. */
export function pushConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY &&
    process.env.VAPID_PRIVATE_KEY &&
    process.env.VAPID_SUBJECT,
  );
}

/** Kirim ke semua perangkat toko. Aman dipanggil dari `after()`: tidak pernah melempar. */
export async function notifyStore(storeId: string, payload: PushPayload) {
  if (!pushConfigured()) return;
  try {
    const db = createAdminClient();
    const { data: targets, error } = await db
      .from("push_subscriptions")
      .select("id, endpoint, p256dh, auth")
      .eq("store_id", storeId);
    if (error) throw error;
    if (!targets?.length) return;
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT!,
      process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
      process.env.VAPID_PRIVATE_KEY!,
    );
    return await dispatchPush({
      targets,
      payload,
      send: (t, body) =>
        webpush.sendNotification(
          { endpoint: t.endpoint, keys: { p256dh: t.p256dh, auth: t.auth } },
          body,
          { TTL: 60 * 60 * 24, urgency: "high" },
        ),
      remove: async (ids) => {
        await db.from("push_subscriptions").delete().in("id", ids);
      },
    });
  } catch (error) {
    console.error("notifyStore gagal", error);
  }
}

/** Beri tahu owner ada pesanan baru dari link toko. Dipanggil dari `after()` di checkout. */
export async function notifyNewOrder(storeId: string, code: string) {
  if (!pushConfigured()) return;
  try {
    const { data: order } = await createAdminClient()
      .from("orders")
      .select(
        "id, code, pre_order_id, customer_name, total, order_items(product_name, qty)",
      )
      .eq("store_id", storeId)
      .eq("code", code)
      .maybeSingle();
    if (!order) return;
    await notifyStore(
      storeId,
      orderPush({
        ...order,
        total: order.total ?? 0,
        items: order.order_items,
      }),
    );
  } catch (error) {
    console.error("notifyNewOrder gagal", error);
  }
}
