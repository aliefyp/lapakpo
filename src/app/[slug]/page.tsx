import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { PoBanner } from "@/components/store/po-banner";
import { StoreShell } from "@/components/store/store-shell";
import { StoreSkeleton } from "@/components/store/skeleton";
import { CalendarClock, MessageCircle } from "lucide-react";
import { isPoOpen } from "@/lib/domain/schedule";
import { waLink } from "@/lib/domain/whatsapp";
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
  // Satu PO yang dibuka: pemesan langsung diarahkan ke menunya. Beberapa (toko ber-izin): daftar.
  const openPos = preOrders.filter((po) => isPoOpen(po));
  if (openPos.length === 1) redirect(`/${slug}/${openPos[0].id}`);
  const closed = preOrders.filter((po) => !isPoOpen(po)).slice(0, 3);

  return (
    <StoreShell store={store}>
      {store.description && (
        <p className="text-ink-soft px-4 pb-4">{store.description}</p>
      )}
      {openPos.length > 1 && (
        <section aria-labelledby="po-dibuka" className="pt-2">
          <h2
            id="po-dibuka"
            className="text-ink-soft px-4 pb-2 text-sm font-semibold"
          >
            PO yang sedang dibuka
          </h2>
          <div className="flex flex-col gap-2">
            {openPos.map((po) => (
              <PoBanner
                key={po.id}
                store={store}
                po={po}
                href={`/${slug}/${po.id}`}
                size="compact"
              />
            ))}
          </div>
        </section>
      )}
      {openPos.length === 0 && (
        <section
          aria-labelledby="belum-ada-po"
          className="t-panel mx-4 mt-2 flex flex-col items-start gap-3 p-5 sm:p-6"
        >
          <span className="t-btn-line grid size-12 place-items-center">
            <CalendarClock aria-hidden className="size-6" strokeWidth={1.75} />
          </span>
          <div>
            <h2 id="belum-ada-po" className="t-heading text-2xl">
              Belum ada PO yang dibuka
            </h2>
            <p className="text-ink-soft mt-1.5 max-w-[48ch]">
              {store.name} belum membuka pre-order baru. Tanyakan jadwalnya,
              atau buka lagi link ini nanti.
            </p>
          </div>
          <a
            href={waLink(
              store.wa_number,
              `Halo ${store.name}, kapan PO berikutnya dibuka?`,
            )}
            className="t-btn mt-1 inline-flex min-h-12 items-center gap-2 px-5 py-2"
          >
            <MessageCircle aria-hidden className="size-5" />
            Tanya jadwal PO berikutnya
          </a>
        </section>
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
