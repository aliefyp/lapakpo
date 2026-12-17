import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Menu } from "@/components/store/menu";
import { PoBanner } from "@/components/store/po-banner";
import { PhotoZoom } from "@/components/store/photo-zoom";
import { StoreShell } from "@/components/store/store-shell";
import { StoreSkeleton } from "@/components/store/skeleton";
import { isPoOpen } from "@/lib/domain/schedule";
import { storagePublicUrl } from "@/lib/supabase/public";
import { getMenu, getPreOrder, getStore } from "@/lib/storefront";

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
  const items = await getMenu(po.id);
  const base = `/${slug}/${po.id}`;
  const bannerUrl = storagePublicUrl(po.banner_path);

  return (
    <StoreShell store={store}>
      <PoBanner store={store} po={po} showAskOwner={false} />
      {bannerUrl && (
        <div className="px-4 pt-4">
          <PhotoZoom src={bannerUrl} name={po.title} label="banner" wide />
        </div>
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
          // PO beberapa tanggal: pemesan belum memilih, jadi pesan WA tidak menyebut tanggal.
          deliveryDate={
            po.delivery_dates.length === 1 ? po.delivery_date : null
          }
        />
      </section>
    </StoreShell>
  );
}
