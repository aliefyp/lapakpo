import { unitPrice, type AddonSnap } from "@/lib/domain/addons";
import { formatDate, formatRupiah } from "@/lib/domain/format";
import {
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
} from "@/lib/domain/status";
import { displayWa } from "@/lib/domain/whatsapp";

/** Lebar area cetak: kertas 58 mm mencetak ±48 mm, kertas 80 mm ±72 mm. */
export const RECEIPT_WIDTH = { 58: "48mm", 80: "72mm" } as const;
export type ReceiptPaper = keyof typeof RECEIPT_WIDTH;

const num = (n: number) => n.toLocaleString("id-ID");

/**
 * Struk printer thermal: satu kolom sempit, hitam saja (printer thermal tidak mencetak abu-abu
 * dengan baik), garis putus-putus sebagai pemisah, angka rata kanan.
 */
export function Receipt({
  id,
  paper,
  store,
  order,
  lines,
  totals,
  issued,
  shipping,
}: {
  /** Keadaan ongkir pesanan diantar: belum diisi (PO dinamis), gratis (PO flat 0), atau nominal. */
  shipping: "pending" | "free" | "fee";
  id: string;
  paper: ReceiptPaper;
  store: {
    name: string;
    pickup_address: string | null;
    wa_number: string | null;
  };
  order: {
    code: string;
    customer_name: string;
    customer_wa: string;
    fulfillment: "pickup" | "delivery";
    address: string | null;
    address_note: string | null;
    delivery_date: string;
    time_note: string | null;
    notes: string | null;
    status: string;
    payment_status: keyof typeof PAYMENT_STATUS_LABEL;
    payment_method: keyof typeof PAYMENT_METHOD_LABEL | null;
    shipping_fee: number | null;
    discount: number;
  };
  lines: {
    product_name: string;
    price: number;
    qty: number;
    addons: AddonSnap[];
  }[];
  totals: { subtotal: number; total: number; paid: number; due: number };
  issued: string;
}) {
  const delivery = order.fulfillment === "delivery";
  const cancelled = order.status === "batal";
  const rule = "my-2 border-t border-dashed border-black";
  const row = "flex justify-between gap-2";

  return (
    <article
      id={id}
      aria-label={`Struk #${order.code}`}
      style={{ width: RECEIPT_WIDTH[paper] }}
      className={`mx-auto bg-white leading-snug text-black tabular-nums [print-color-adjust:exact] ${paper === 58 ? "text-[11px]" : "text-[12.5px]"}`}
    >
      <header className="text-center">
        <p
          className={`font-bold ${paper === 58 ? "text-[14px]" : "text-[16px]"}`}
        >
          {store.name}
        </p>
        {store.pickup_address && <p>{store.pickup_address}</p>}
        {store.wa_number && <p>WA {displayWa(store.wa_number)}</p>}
      </header>

      <div className={rule} />
      <dl className="space-y-0.5">
        <div className={row}>
          <dt>No.</dt>
          <dd className="font-bold">#{order.code}</dd>
        </div>
        <div className={row}>
          <dt>Tanggal</dt>
          <dd>{formatDate(issued, { weekday: false })}</dd>
        </div>
        <div className={row}>
          <dt>Pemesan</dt>
          <dd className="text-right">{order.customer_name}</dd>
        </div>
        <div className={row}>
          <dt>WA</dt>
          <dd>{displayWa(order.customer_wa)}</dd>
        </div>
        <div className={row}>
          <dt>{delivery ? "Diantar" : "Diambil"}</dt>
          <dd className="text-right">
            {formatDate(order.delivery_date, { weekday: false })}
            {order.time_note && `, ${order.time_note}`}
          </dd>
        </div>
      </dl>
      {delivery && order.address && (
        <p className="mt-0.5">
          {order.address}
          {order.address_note && ` (${order.address_note})`}
        </p>
      )}

      <div className={rule} />
      <ul className="space-y-1">
        {lines.map((line, index) => {
          const unit = unitPrice(line);
          return (
            <li key={index}>
              <p className="font-bold">{line.product_name}</p>
              {line.addons.length > 0 && (
                <p>+ {line.addons.map((a) => a.name).join(", ")}</p>
              )}
              <p className={row}>
                <span>
                  {line.qty} x {num(unit)}
                </span>
                <span>{num(unit * line.qty)}</span>
              </p>
            </li>
          );
        })}
      </ul>

      <div className={rule} />
      <dl className="space-y-0.5">
        <div className={row}>
          <dt>Subtotal</dt>
          <dd>{num(totals.subtotal)}</dd>
        </div>
        {delivery && (
          <div className={row}>
            <dt>Ongkir</dt>
            <dd>
              {shipping === "pending"
                ? "Belum diisi"
                : shipping === "free"
                  ? "Gratis"
                  : num(order.shipping_fee ?? 0)}
            </dd>
          </div>
        )}
        {order.discount > 0 && (
          <div className={row}>
            <dt>Diskon</dt>
            <dd>-{num(order.discount)}</dd>
          </div>
        )}
        <div
          className={`${row} mt-1 font-bold ${paper === 58 ? "text-[13px]" : "text-[15px]"}`}
        >
          <dt>TOTAL</dt>
          <dd>{formatRupiah(totals.total)}</dd>
        </div>
        {!cancelled && totals.paid > 0 && (
          <div className={row}>
            <dt>Dibayar</dt>
            <dd>-{num(totals.paid)}</dd>
          </div>
        )}
        {!cancelled && (
          <div className={`${row} font-bold`}>
            <dt>Sisa tagihan</dt>
            <dd>{num(totals.due)}</dd>
          </div>
        )}
      </dl>

      <p className="mt-2 text-center font-bold tracking-wide uppercase">
        {cancelled
          ? "*** Dibatalkan ***"
          : `*** ${PAYMENT_STATUS_LABEL[order.payment_status]} ***`}
      </p>
      {order.payment_method && !cancelled && (
        <p className="text-center">
          Dibayar lewat {PAYMENT_METHOD_LABEL[order.payment_method]}
        </p>
      )}
      {order.notes && (
        <>
          <div className={rule} />
          <p>Catatan: {order.notes}</p>
        </>
      )}

      <div className={rule} />
      <footer className="text-center">
        <p>Terima kasih sudah memesan</p>
        <p className="mt-1 text-[10px]">
          Dibuat dengan Lapak PO oleh bitbaki.com
        </p>
      </footer>
    </article>
  );
}
