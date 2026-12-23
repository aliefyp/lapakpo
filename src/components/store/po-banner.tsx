import Link from "next/link";
import { ChevronRight, MessageCircle } from "lucide-react";
import { formatDateChoices, formatShortDateTime } from "@/lib/domain/format";
import {
  TIMEZONE_LABEL,
  isPoOpen,
  type StoreTimezone,
} from "@/lib/domain/schedule";
import { askOwnerMessage, waLink } from "@/lib/domain/whatsapp";
import type { PreOrder, Store } from "@/lib/storefront";
import { storagePublicUrl } from "@/lib/supabase/public";

/**
 * Pita PO: nama PO, lalu batas tutup dan tanggal kirim (atau pilihannya) sebagai dua baris label-nilai. Saat tutup, berganti menjadi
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
  // Hanya di daftar PO (ber-href); di halaman PO banner tampil utuh di bawah pita.
  const imageUrl = href ? storagePublicUrl(po.banner_path) : null;
  const tz = TIMEZONE_LABEL[store.timezone as StoreTimezone] ?? "WIB";
  const deadline = `${formatShortDateTime(po.closes_at, store.timezone)} ${tz}`;
  const display = `t-display block ${
    size === "large" ? "text-[2.75rem]" : "text-3xl"
  }`;
  // Saat tutup, pita itu sendiri berganti: "PO TUTUP" menjadi baris utama, nama PO di bawahnya.
  const heading = open ? (
    <span className={display}>{po.title}</span>
  ) : (
    <>
      <span className={display}>PO tutup</span>
      <span className="t-subdisplay mt-1 block text-xl">{po.title}</span>
    </>
  );
  const meta = (
    <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5 text-base leading-snug">
      <dt className="opacity-80">{open ? "Tutup" : "Sudah tutup"}</dt>
      <dd className="font-semibold">{deadline}</dd>
      <dt className="opacity-80">Kirim</dt>
      <dd className="font-semibold">{formatDateChoices(po.delivery_dates)}</dd>
    </dl>
  );
  const Heading = size === "large" ? "h1" : "h2";

  return (
    <section
      data-closed={open ? undefined : ""}
      className="t-banner t-bleed relative py-5"
    >
      <div className="px-4 md:mx-auto md:max-w-lg">
        {href ? (
          <Link href={href} className="block after:absolute after:inset-0">
            {imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- banner PO dari Supabase Storage
              <img
                src={imageUrl}
                alt=""
                loading="lazy"
                decoding="async"
                className="mb-3 aspect-[2/1] w-full rounded-(--t-radius) object-cover"
              />
            )}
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
            className="t-btn-ground relative z-10 mt-4 inline-flex h-11 items-center gap-2 px-4"
          >
            <MessageCircle aria-hidden className="size-4" />
            Tanya owner via WhatsApp
          </a>
        )}
      </div>
    </section>
  );
}
