import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Menu } from "@/components/store/menu";
import { PoBanner } from "@/components/store/po-banner";
import { StoreShell } from "@/components/store/store-shell";
import { StoreSkeleton } from "@/components/store/skeleton";
import { formatShortDate } from "@/lib/domain/format";
import { isPoOpen, orderableDates } from "@/lib/domain/schedule";
import { getMenu, getPreOrder, getStore } from "@/lib/storefront";

type Props = PageProps<"/[slug]/[poId]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, poId } = await params;
  const store = await getStore(slug);
  const po = store && (await getPreOrder(store.id, poId));
  return store && po ? { title: `${po.title} · ${store.name}` } : {};
}

export default function PoPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<StoreSkeleton />}>
      <PoContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function PoContent({
  params,
  searchParams,
}: Pick<Props, "params" | "searchParams">) {
  const { slug, poId } = await params;
  const { tanggal } = await searchParams;
  const store = await getStore(slug);
  if (!store) notFound();
  const po = await getPreOrder(store.id, poId);
  if (!po) notFound();

  const open = isPoOpen(po);
  const dates = open ? orderableDates(po, store.timezone) : [];
  const requested = typeof tanggal === "string" ? tanggal : null;
  const date =
    po.date_mode === "fixed"
      ? po.fixed_date
      : requested && dates.includes(requested)
        ? requested
        : (dates[0] ?? null);
  const items = await getMenu(po.id, date);
  const base = `/${slug}/${po.id}`;

  return (
    <StoreShell store={store}>
      <PoBanner store={store} po={po} showAskOwner={false} />
      {po.description && (
        <p className="text-ink-soft px-4 pt-4">{po.description}</p>
      )}

      {open && po.date_mode === "range" && (
        <section aria-labelledby="tanggal-kirim" className="pt-5">
          <h2
            id="tanggal-kirim"
            className="text-ink-soft px-4 text-sm font-semibold"
          >
            Pilih tanggal kirim
          </h2>
          {dates.length > 0 ? (
            <div className="relative">
              <ul className="mt-2 flex snap-x scroll-px-4 [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-2 md:[scrollbar-width:thin]">
                {dates.map((d) => {
                  const [weekday, rest] = formatShortDate(d).split(", ");
                  const selected = d === date;
                  return (
                    <li key={d} className="snap-start">
                      <Link
                        href={`${base}?tanggal=${d}`}
                        replace
                        scroll={false}
                        aria-current={selected ? "date" : undefined}
                        className={`flex h-16 w-16 flex-col items-center justify-center rounded-md leading-tight ${
                          selected ? "bg-ink text-ground" : "bg-field text-ink"
                        }`}
                      >
                        <span className="text-xs">{weekday}</span>
                        <span className="font-bold [font-stretch:87.5%]">
                          {rest}
                        </span>
                      </Link>
                    </li>
                  );
                })}
                <li aria-hidden className="w-2 shrink-0" />
              </ul>
              <div
                aria-hidden
                className="from-ground pointer-events-none absolute inset-y-0 right-0 hidden w-12 bg-linear-to-l md:block"
              />
            </div>
          ) : (
            <p className="px-4 pt-2">
              Semua tanggal untuk PO ini sudah penuh atau lewat.
            </p>
          )}
        </section>
      )}

      <section aria-label="Menu" className="flex flex-1 flex-col pt-2">
        <Menu
          poId={po.id}
          items={items}
          open={open && date !== null}
          checkoutHref={`${base}/pesan?tanggal=${date ?? ""}`}
          store={{ name: store.name, wa_number: store.wa_number }}
          poTitle={po.title}
          deliveryDate={date}
        />
      </section>
    </StoreShell>
  );
}
