"use client";

import { useCallback, useEffect, useState } from "react";
import {
  removeSubscription,
  saveSubscription,
} from "@/app/dashboard/notifikasi/actions";
import { useToast } from "@/components/owner/toast";

export type PushStatus =
  | "checking"
  /** Browser tanpa Web Push. */
  | "unsupported"
  /** iPhone/iPad: push hanya jalan sesudah dipasang ke layar utama. */
  | "ios-install"
  | "denied"
  | "ready"
  | "active";

function urlBase64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4))
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const raw = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

async function currentSubscription() {
  const registration = await navigator.serviceWorker.getRegistration();
  return registration ? await registration.pushManager.getSubscription() : null;
}

/**
 * Status notifikasi di perangkat ini, dan cara mengaktifkan atau mematikannya. `endpoints` adalah
 * langganan toko yang sudah tersimpan di server; perangkat dianggap aktif bila langganan
 * browsernya ada di sana.
 */
export function usePush(publicKey: string, endpoints: string[]) {
  const toast = useToast();
  const [status, setStatus] = useState<PushStatus>("checking");
  const [endpoint, setEndpoint] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const known = endpoints.join("\n");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const ua = navigator.userAgent;
      const ios =
        /iPhone|iPad|iPod/.test(ua) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as { standalone?: boolean }).standalone === true;
      let next: PushStatus = "ready";
      let current: string | null = null;
      if (ios && !standalone) next = "ios-install";
      else if (
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window)
      )
        next = "unsupported";
      else if (Notification.permission === "denied") next = "denied";
      else {
        const sub = await currentSubscription().catch(() => null);
        if (sub && known.split("\n").includes(sub.endpoint)) {
          next = "active";
          current = sub.endpoint;
        }
      }
      if (cancelled) return;
      setStatus(next);
      setEndpoint(current);
    })();
    return () => {
      cancelled = true;
    };
  }, [known]);

  const enable = useCallback(async () => {
    setBusy(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "denied" : "ready");
        toast({
          message: "Izin notifikasi tidak diberikan.",
          tone: "error",
        });
        return;
      }
      await navigator.serviceWorker.register("/sw.js");
      const registration = await navigator.serviceWorker.ready;
      const sub =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToBytes(publicKey),
        }));
      const json = sub.toJSON();
      const result = await saveSubscription({
        endpoint: sub.endpoint,
        p256dh: json.keys?.p256dh ?? "",
        auth: json.keys?.auth ?? "",
        userAgent: navigator.userAgent,
      });
      if (!result.ok) {
        await sub.unsubscribe().catch(() => {});
        toast({ message: result.message, tone: "error" });
        return;
      }
      setStatus("active");
      setEndpoint(sub.endpoint);
      toast({ message: result.message, tone: "done" });
    } catch (error) {
      console.error("aktifkan notifikasi gagal", error);
      toast({
        message: "Notifikasi gagal diaktifkan di perangkat ini. Coba lagi.",
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  }, [publicKey, toast]);

  const disable = useCallback(async () => {
    setBusy(true);
    try {
      const sub = await currentSubscription();
      if (sub) {
        await removeSubscription(sub.endpoint);
        await sub.unsubscribe().catch(() => {});
      }
      setStatus("ready");
      setEndpoint(null);
      toast({
        message: "Notifikasi dimatikan di perangkat ini.",
        tone: "done",
      });
    } catch (error) {
      console.error("matikan notifikasi gagal", error);
      toast({ message: "Gagal mematikan. Coba lagi.", tone: "error" });
    } finally {
      setBusy(false);
    }
  }, [toast]);

  return { status, endpoint, busy, enable, disable };
}
