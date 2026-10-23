import Link from "next/link";
import { ChevronRight, MessageCircle } from "lucide-react";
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
  const display = `block leading-[0.95] font-extrabold tracking-tight text-balance uppercase [font-stretch:75%] ${
    size === "large" ? "text-[2.75rem]" : "text-3xl"
  }`;
  // Saat tutup, pita itu sendiri berganti: "PO TUTUP" menjadi baris utama, nama PO di bawahnya.
  const heading = open ? (
    <span className={display}>{po.title}</span>
  ) : (
    <>
      <span className={display}>PO tutup</span>
      <span className="mt-1 block text-xl leading-tight font-bold uppercase [font-stretch:75%]">
        {po.title}
      </span>
    </>
  );
  const parts = [
    deliveryLabel(po),
    open ? `Tutup ${deadline}` : `Sudah tutup ${deadline}`,
  ].filter((p): p is string => Boolean(p));
  const meta = (
    <span className="mt-3 block text-[0.95rem] leading-snug font-medium">
      {parts.map((part, i) => (
        <span key={part}>
          {i > 0 && " · "}
          <span className="whitespace-nowrap">{part}</span>
        </span>
      ))}
    </span>
  );
  const Heading = size === "large" ? "h1" : "h2";

  return (
    <section
      className={`relative py-5 md:mx-[calc(50%-50vw)] ${
        open ? "bg-banner text-banner-ink" : "bg-ink text-ground"
      }`}
    >
      <div className="px-4 md:mx-auto md:max-w-lg">
        {href ? (
          <Link href={href} className="block after:absolute after:inset-0">
            <Heading>{heading}</Heading>
            {meta}
            <span className="mt-3 inline-flex items-center gap-1 font-semibold underline underline-offset-4">
              Lihat menu
              <ChevronRight aria-hidden className="size-4" />
            </span>
          </Link>
        ) : (
          <>
            <Heading>{heading}</Heading>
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
            className="bg-ground text-ink relative z-10 mt-4 inline-flex h-11 items-center gap-2 rounded-md px-4 font-semibold"
          >
            <MessageCircle aria-hidden className="size-4" />
            Tanya owner via WhatsApp
          </a>
        )}
      </div>
    </section>
  );
}
