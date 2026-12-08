import { unitPrice } from "./addons";
import { pointMapsUrl, type Point } from "./location";
import { formatDate, formatRupiah } from "./format";

/**
 * Seragamkan nomor WA Indonesia ke format 62xxxxxxxxxx.
 * Menerima "0812-3456-7890", "+62 812 3456 7890", "62812...", "812...". Null bila tidak valid.
 */
export function normalizeWa(input: string): string | null {
  let digits = input.replace(/[^\d]/g, "");
  if (digits.startsWith("0")) digits = `62${digits.slice(1)}`;
  else if (digits.startsWith("8")) digits = `62${digits}`;
  return /^62\d{8,13}$/.test(digits) ? digits : null;
}

/**
 * Awalan nomor untuk mencari pelanggan sambil mengetik: "0812-34", "+62 812 34" dan "81234" semuanya
 * menjadi "6281234". Null bila isiannya bukan angka (berarti dicari sebagai nama) atau kosong.
 */
export function waSearchKey(input: string): string | null {
  if (/[a-z]/i.test(input)) return null;
  let digits = input.replace(/[^\d]/g, "");
  if (!digits) return null;
  if (digits.startsWith("0")) digits = `62${digits.slice(1)}`;
  else if (digits.startsWith("8")) digits = `62${digits}`;
  return digits;
}

/** 6281234567890 → "0812-3456-7890" untuk ditampilkan. */
export function displayWa(wa: string): string {
  const local = `0${wa.slice(2)}`;
  return local.replace(/^(\d{4})(\d{4})(\d+)$/, "$1-$2-$3");
}

export function waLink(number: string, text?: string): string {
  const base = `https://wa.me/${number}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export type OrderMessageInput = {
  storeName: string;
  poTitle: string;
  code: string;
  customerName: string;
  customerWa: string;
  deliveryDate: string;
  fulfillment: "pickup" | "delivery";
  address?: string | null;
  addressNote?: string | null;
  /** Titik alamat antar, bila pemesan menandainya. */
  addressPoint?: Point | null;
  pickupAddress?: string | null;
  timeNote?: string | null;
  notes?: string | null;
  items: {
    name: string;
    qty: number;
    price: number;
    addons?: { name: string; price: number }[];
  }[];
  subtotal: number;
  /**
   * Ongkir pesanan diantar: nominal yang sudah tercatat (PO flat), "free" bila gratis, atau
   * "pending" bila owner yang menentukan (PO dinamis). Tanpa nilai dianggap "pending".
   */
  shipping?: number | "free" | "pending";
  orderUrl: string;
};

/** Pesan yang dikirim pemesan ke WA owner setelah checkout. */
export function orderMessage(o: OrderMessageInput): string {
  const lines = [
    `Halo ${o.storeName}, saya mau konfirmasi pesanan *#${o.code}*`,
    `PO: ${o.poTitle}`,
    "",
    ...o.items.flatMap((i) => [
      `• ${i.name} × ${i.qty} = ${formatRupiah(unitPrice(i) * i.qty)}`,
      ...(i.addons?.length
        ? [`   + ${i.addons.map((a) => a.name).join(", ")}`]
        : []),
    ]),
    `*Subtotal: ${formatRupiah(o.subtotal)}*`,
    "",
    `Nama: ${o.customerName}`,
    `WA: ${displayWa(o.customerWa)}`,
    `Tanggal: ${formatDate(o.deliveryDate)}`,
  ];
  if (o.fulfillment === "pickup") {
    lines.push(
      `Ambil sendiri${o.pickupAddress ? ` di ${o.pickupAddress}` : ""}`,
    );
  } else {
    lines.push(
      `Diantar ke: ${o.address}${o.addressNote ? ` (${o.addressNote})` : ""}`,
    );
    if (o.addressPoint) lines.push(`Titik: ${pointMapsUrl(o.addressPoint)}`);
    const shipping = o.shipping ?? "pending";
    if (shipping === "pending") lines.push("Ongkir: menunggu konfirmasi");
    else {
      const fee = shipping === "free" ? 0 : shipping;
      lines.push(
        `Ongkir: ${fee > 0 ? formatRupiah(fee) : "gratis"}`,
        `*Total: ${formatRupiah(o.subtotal + fee)}*`,
      );
    }
  }
  if (o.timeNote) lines.push(`Jam: ${o.timeNote}`);
  if (o.notes) lines.push(`Catatan: ${o.notes}`);
  lines.push("", `Detail pesanan: ${o.orderUrl}`);
  return lines.join("\n");
}

export type AskOwnerReason = "po_closed" | "quota_exceeded";

/** Pesan "Tanya owner" saat PO tutup atau kuota habis. */
export function askOwnerMessage(input: {
  storeName: string;
  poTitle: string;
  reason: AskOwnerReason;
  deliveryDate?: string | null;
  items: { name: string; qty: number }[];
}): string {
  const what = input.items.length
    ? input.items.map((i) => `${i.name} ${i.qty}`).join(", ")
    : "dari PO ini";
  const when = input.deliveryDate
    ? ` untuk ${formatDate(input.deliveryDate)}`
    : "";
  const why =
    input.reason === "po_closed"
      ? "tapi PO-nya sudah tutup"
      : "tapi kuotanya sudah habis";
  return `Halo ${input.storeName}, saya mau pesan ${what}${when} (${input.poTitle}), ${why}. Apakah masih bisa?`;
}
