"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/owner/toast";
import { createBrowserSupabase } from "@/lib/supabase/browser";

/**
 * Mendengarkan pesanan baru tokonya lewat Supabase Realtime selama dashboard terbuka: toast untuk
 * pesanan dari link toko, lalu `router.refresh()` supaya papan PO, Dashboard, dan angka menu ikut
 * diperbarui. Tanpa tampilan sendiri.
 */
export function OrderLive({ storeId }: { storeId: string }) {
  const router = useRouter();
  const toast = useToast();

  useEffect(() => {
    const supabase = createBrowserSupabase();
    let channel: ReturnType<typeof supabase.channel> | undefined;
    let cancelled = false;

    (async () => {
      // Tanpa token owner, Realtime memakai kunci publik dan RLS `orders` menolak semua baris.
      const { data } = await supabase.auth.getSession();
      if (cancelled || !data.session) return;
      await supabase.realtime.setAuth(data.session.access_token);
      if (cancelled) return;
      channel = supabase
        .channel(`pesanan-${storeId}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "orders",
            filter: `store_id=eq.${storeId}`,
          },
          (payload) => {
            const order = payload.new as {
              customer_name: string;
              pre_order_id: string;
              source: "link" | "manual";
            };
            // Pesanan manual dibuat owner sendiri; cukup segarkan tampilannya.
            if (order.source === "link")
              toast({
                message: `Pesanan baru dari ${order.customer_name}`,
                tone: "done",
                action: {
                  label: "Lihat",
                  run: () => router.push(`/dashboard/po/${order.pre_order_id}`),
                },
              });
            router.refresh();
          },
        )
        .subscribe();
    })();

    // Browser menangguhkan koneksi di latar (terutama iPhone); susul yang terlewat saat kembali.
    const onVisible = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [storeId, router, toast]);

  return null;
}
