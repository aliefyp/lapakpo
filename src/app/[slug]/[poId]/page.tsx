import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Menu } from "@/components/store/menu";
import { PoBanner } from "@/components/store/po-banner";
import { StoreShell } from "@/components/store/store-shell";
import { StoreSkeleton } from "@/components/store/skeleton";
import { isPoOpen } from "@/lib/domain/schedule";
import {
  getMenu,
  getPreOrder,
  getStore,
  getVisiblePreOrders,
} from "@/lib/storefront";

type Props = PageProps<"/[slug]/[poId]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, poId } = await params;
  const store = await getStore(slug);
  const po = store && (await getPreOrder(store.id, poId));
  return store && po ? { title: `${po.title} · ${store.name}` } : {};
}

export default function PoPage({ params }: Props) {
  return (
    <Suspense fallback={<StoreSkeleton />}>
      <PoContent params={params} />
    </Suspense>
  );
}

async function PoContent({ params }: Pick<Props, "params">) {
  const { slug, poId } = await params;
  const store = await getStore(slug);
  if (!store) notFound();
  const po = await getPreOrder(store.id, poId);
  if (!po) notFound();

  const open = isPoOpen(po);
  const [items, preOrders] = await Promise.all([
    getMenu(po.id),
    open ? [] : getVisiblePreOrders(store.id),
  ]);
  // Link PO lama: arahkan pemesan ke PO yang sedang dibuka (paling banyak satu per toko).
  const current = preOrders.find((p) => p.id !== po.id && isPoOpen(p));
  const base = `/${slug}/${po.id}`;

  return (
    <StoreShell store={store}>
      <PoBanner store={store} po={po} showAskOwner={false} />
      {current && (
        <section aria-labelledby="po-dibuka" className="pt-6">
          <h2
            id="po-dibuka"
            className="text-ink-soft px-4 pb-2 text-sm font-semibold"
          >
            PO yang sedang dibuka
          </h2>
          <PoBanner
            store={store}
            po={current}
            href={`/${slug}/${current.id}`}
            size="compact"
          />
        </section>
      )}
      {po.description && (
        <p className="text-ink-soft px-4 pt-4">{po.description}</p>
      )}

      <section aria-label="Menu" className="flex flex-1 flex-col pt-2">
        <Menu
          poId={po.id}
          items={items}
          open={open}
          checkoutHref={`${base}/pesan`}
          store={{ name: store.name, wa_number: store.wa_number }}
          poTitle={po.title}
          deliveryDate={po.delivery_date}
        />
      </section>
    </StoreShell>
  );
}
