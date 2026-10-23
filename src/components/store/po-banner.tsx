import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { formatShortDate, formatShortDateTime } from "@/lib/domain/format";
import {
  TIMEZONE_LABEL,
  isPoOpen,
  type StoreTimezone,
} from "@/lib/domain/schedule";
import { askOwnerMessage, waLink } from "@/lib/domain/whatsapp";
import type { PreOrder, Store } from "@/lib/storefront";

function deliveryLabel(po: PreOrder) {
  if (po.date_mode === "fixed" && po.fixed_date)
    return `Kirim ${formatShortDate(po.fixed_date)}`;
  if (po.range_start && po.range_end) {
    return `Kirim ${formatShortDate(po.range_start)} – ${formatShortDate(po.range_end)}`;
  }
  return null;
}

/**
 * Pita PO: nama PO, tanggal kirim, batas tutup. Saat tutup, berganti menjadi
 * pita "PO tutup" dengan jalan keluar ke WhatsApp owner.
 */
export function PoBanner({
  store,
  po,
  href,
  size = "large",
  showAskOwner = true,
}: {
  store: Store;
  po: PreOrder;
  href?: string;
  size?: "large" | "compact";
  showAskOwner?: boolean;
}) {
  const open = isPoOpen(po);
  const tz = TIMEZONE_LABEL[store.timezone as StoreTimezone] ?? "WIB";
  const deadline = `${formatShortDateTime(po.closes_at, store.timezone)} ${tz}`;
  const title = (
    <span
      className={`block leading-[0.95] font-extrabold tracking-tight text-balance uppercase [font-stretch:75%] ${
        size === "large" ? "text-[2.75rem]" : "text-3xl"
      }`}
    >
      {po.title}
    </span>
  );
  const meta = (
    <span className="mt-3 block text-[0.95rem] leading-snug font-medium">
      {[
        deliveryLabel(po),
        open ? `Tutup ${deadline}` : `Sudah tutup ${deadline}`,
      ]
        .filter(Boolean)
        .join(" · ")}
    </span>
  );

  return (
    <section
      className={`relative px-4 py-5 ${
        open
          ? "bg-banner text-banner-ink"
          : "border-line bg-field text-ink border-y-2 border-dashed"
      }`}
    >
      {!open && (
        <span className="text-danger mb-2 inline-block rounded-sm border-2 border-current px-1.5 text-xs font-extrabold tracking-wider uppercase">
          PO tutup
        </span>
      )}
      {href ? (
        <Link href={href} className="block after:absolute after:inset-0">
          {size === "large" ? <h1>{title}</h1> : <h2>{title}</h2>}
          {meta}
        </Link>
      ) : (
        <>
          {size === "large" ? <h1>{title}</h1> : <h2>{title}</h2>}
          {meta}
        </>
      )}
      {!open && showAskOwner && (
        <a
          href={waLink(
            store.wa_number,
            askOwnerMessage({
              storeName: store.name,
              poTitle: po.title,
              reason: "po_closed",
              items: [],
            }),
          )}
          className="bg-accent text-accent-ink relative z-10 mt-4 inline-flex h-11 items-center gap-2 rounded-md px-4 font-semibold"
        >
          <MessageCircle aria-hidden className="size-4" />
          Tanya owner via WhatsApp
        </a>
      )}
    </section>
  );
}
