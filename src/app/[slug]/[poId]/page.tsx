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
    getVisiblePreOrders(store.id),
  ]);
  // PO lain yang sedang dibuka: link PO lama mengarah ke sana; PO yang dibuka menampilkannya
  // sebagai pilihan lain (toko ber-izin bisa punya lebih dari satu PO yang dibuka).
  const others = preOrders.filter((p) => p.id !== po.id && isPoOpen(p));
  const base = `/${slug}/${po.id}`;

  return (
    <StoreShell store={store}>
      <PoBanner store={store} po={po} showAskOwner={false} />
      {others.length > 0 && (
        <section aria-labelledby="po-dibuka" className="pt-6">
          <h2
            id="po-dibuka"
            className="text-ink-soft px-4 pb-2 text-sm font-semibold"
          >
            {open ? "PO lain yang sedang dibuka" : "PO yang sedang dibuka"}
          </h2>
          <div className="flex flex-col gap-2">
            {others.map((other) => (
              <PoBanner
                key={other.id}
                store={store}
                po={other}
                href={`/${slug}/${other.id}`}
                size="compact"
              />
            ))}
          </div>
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
