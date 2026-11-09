import { formatRupiah } from "./format";

export type PushPayload = {
  title: string;
  body: string;
  /** Tujuan saat notifikasi diketuk. */
  url: string;
  /** Notifikasi dengan tag sama saling menggantikan, jadi pengiriman ganda tidak menumpuk. */
  tag: string;
};

export type PushOrder = {
  id: string;
  code: string;
  pre_order_id: string;
  customer_name: string;
  total: number;
  items: { product_name: string; qty: number }[];
};

const BODY_MAX = 160;

/** Isi notifikasi pesanan baru: "Rina · Rp 120.000 · 2× Risoles Mayo, 1× Bolu". */
export function orderPush(order: PushOrder): PushPayload {
  const items = order.items
    .map((item) => `${item.qty}× ${item.product_name}`)
    .join(", ");
  const body = [order.customer_name, formatRupiah(order.total), items]
    .filter(Boolean)
    .join(" · ");
  return {
    title: `Pesanan baru #${order.code}`,
    body: body.length > BODY_MAX ? `${body.slice(0, BODY_MAX - 1)}…` : body,
    url: `/dashboard/po/${order.pre_order_id}`,
    tag: `pesanan-${order.code}`,
  };
}

/** Notifikasi uji dari halaman Toko. */
export function testPush(): PushPayload {
  return {
    title: "Notifikasi Lapak PO aktif",
    body: "Pesanan baru dari link toko akan muncul seperti ini.",
    url: "/dashboard",
    tag: "tes",
  };
}

/** "Chrome di Android" dari user agent; cukup untuk membedakan perangkat di daftar. */
export function deviceLabel(userAgent: string): string {
  const os = /iPhone/.test(userAgent)
    ? "iPhone"
    : /iPad/.test(userAgent)
      ? "iPad"
      : /Android/.test(userAgent)
        ? "Android"
        : /Windows/.test(userAgent)
          ? "Windows"
          : /Mac OS X|Macintosh/.test(userAgent)
            ? "Mac"
            : /Linux/.test(userAgent)
              ? "Linux"
              : "";
  // Urutan penting: Edge dan Opera juga memuat "Chrome", Chrome di iOS memakai "CriOS".
  const browser = /Edg\//.test(userAgent)
    ? "Edge"
    : /OPR\//.test(userAgent)
      ? "Opera"
      : /Firefox\/|FxiOS/.test(userAgent)
        ? "Firefox"
        : /Chrome\/|CriOS/.test(userAgent)
          ? "Chrome"
          : /Safari\//.test(userAgent)
            ? "Safari"
            : "Browser";
  return os ? `${browser} di ${os}` : browser;
}
