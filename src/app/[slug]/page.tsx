import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { PoBanner } from "@/components/store/po-banner";
import { StoreShell } from "@/components/store/store-shell";
import { StoreSkeleton } from "@/components/store/skeleton";
import { isPoOpen } from "@/lib/domain/schedule";
import { getStore, getVisiblePreOrders } from "@/lib/storefront";

export async function generateMetadata({
  params,
}: PageProps<"/[slug]">): Promise<Metadata> {
  const store = await getStore((await params).slug);
  return store
    ? {
        title: `${store.name} · Pre-order`,
        description: store.description ?? undefined,
      }
    : {};
}

export default function StorePage({ params }: PageProps<"/[slug]">) {
  return (
    <Suspense fallback={<StoreSkeleton />}>
      <StoreContent params={params} />
    </Suspense>
  );
}

async function StoreContent({
  params,
}: {
  params: PageProps<"/[slug]">["params"];
}) {
  const { slug } = await params;
  const store = await getStore(slug);
  if (!store) notFound();

  const preOrders = await getVisiblePreOrders(store.id);
  const open = preOrders.filter((po) => isPoOpen(po));
  if (open.length === 1) redirect(`/${slug}/${open[0].id}`);
  const closed = preOrders.filter((po) => !isPoOpen(po)).slice(0, 3);

  return (
    <StoreShell store={store}>
      {store.description && (
        <p className="text-ink-soft px-4 pb-4">{store.description}</p>
      )}
      {open.length > 0 ? (
        <div className="flex flex-col gap-2">
          {open.map((po) => (
            <PoBanner
              key={po.id}
              store={store}
              po={po}
              href={`/${slug}/${po.id}`}
              size="compact"
            />
          ))}
        </div>
      ) : (
        <p className="px-4 py-6 text-lg">
          Belum ada PO yang dibuka. Pantau terus, atau chat {store.name} untuk
          tanya jadwal PO berikutnya.
        </p>
      )}
      {closed.length > 0 && (
        <div className="mt-8 flex flex-col gap-2">
          <h2 className="text-ink-soft px-4 text-sm font-semibold">
            PO sebelumnya
          </h2>
          {closed.map((po) => (
            <PoBanner key={po.id} store={store} po={po} size="compact" />
          ))}
        </div>
      )}
    </StoreShell>
  );
}
