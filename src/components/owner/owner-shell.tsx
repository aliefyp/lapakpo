import { Suspense } from "react";
import { headers } from "next/headers";
import Link from "next/link";
import { ArrowRight, ExternalLink, LogOut } from "lucide-react";
import { signOut } from "@/app/masuk/actions";
import { LapakPoMark, LapakPoWordmark } from "@/components/brand-mark";
import { ConfirmButton } from "@/components/owner/confirm-button";
import { CopyButton } from "@/components/owner/copy-button";
import { OrderLive } from "@/components/owner/order-live";
import { NewBadge, OwnerNav, OwnerSideNav } from "@/components/owner/owner-nav";
import { FlashToast } from "@/components/owner/flash-toast";
import { ToastProvider } from "@/components/owner/toast";
import { getNewOrderCount, requireOwner } from "@/lib/owner";

/**
 * Kerangka dashboard owner: panel navy membulat di kiri (bar navy di atas pada HP) dan kanvas abu
 * tempat halaman menaruh kartu-kartu putihnya.
 */
export function OwnerShell({
  children,
  fontClass = "",
}: {
  children: React.ReactNode;
  fontClass?: string;
}) {
  return (
    <div data-app="owner" className={`contents ${fontClass}`}>
      <ToastProvider>
        <Suspense fallback={null}>
          <FlashToast />
        </Suspense>
        <Suspense fallback={null}>
          <LiveOrders />
        </Suspense>
        <div className="bg-frame text-ink min-h-dvh pb-[calc(4rem+env(safe-area-inset-bottom))] lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:pb-0 print:block print:min-h-0 print:bg-transparent print:pb-0">
          <aside
            aria-label="Panel Lapak PO"
            className="bg-sidebar text-sidebar-ink sticky top-3 m-3 hidden h-[calc(100dvh-1.5rem)] flex-col rounded-3xl py-5 lg:flex print:hidden"
          >
            <Wordmark large className="px-5" />
            <Suspense fallback={<div className="mx-6 mt-6 h-10" />}>
              <StoreScope />
            </Suspense>
            <div className="mt-5">
              <Suspense fallback={null}>
                <OwnerSideNav badge={<PoBadge variant="side" />} />
              </Suspense>
            </div>
            <div className="mt-auto flex flex-col gap-3 px-3">
              <Suspense fallback={null}>
                <StoreCard />
              </Suspense>
              <ConfirmButton
                action={signOut}
                label="Keluar"
                question="Keluar dari akun ini?"
                confirmLabel="Ya, keluar"
                stack
                tone="dark"
                icon={
                  <LogOut aria-hidden className="size-4" strokeWidth={1.75} />
                }
                className="text-sidebar-soft hover:text-sidebar-ink hover:bg-sidebar-hover flex h-10 w-full items-center gap-3 rounded-full px-4 text-sm transition-colors"
              />
            </div>
          </aside>

          <header className="bg-sidebar text-sidebar-ink flex h-14 items-center gap-2 px-4 lg:hidden print:hidden">
            <Wordmark compact />
            <Suspense fallback={<span className="flex-1" />}>
              <StoreName />
            </Suspense>
          </header>

          <div className="flex min-h-[calc(100dvh-3.5rem)] min-w-0 flex-col lg:min-h-dvh print:min-h-0">
            {children}
          </div>

          <Suspense fallback={null}>
            <OwnerNav badge={<PoBadge variant="bottom" />} />
          </Suspense>
        </div>
      </ToastProvider>
    </div>
  );
}

/**
 * Angka pesanan baru di menu Pre Order. Dikirim ke navigasi sebagai slot dengan Suspense sendiri
 * supaya navigasinya tetap dirender seperti biasa (ia menyembunyikan diri di halaman form).
 */
function PoBadge({ variant }: { variant: "side" | "bottom" }) {
  return (
    <Suspense fallback={null}>
      <PoBadgeCount variant={variant} />
    </Suspense>
  );
}

async function PoBadgeCount({ variant }: { variant: "side" | "bottom" }) {
  const count = await getNewOrderCount();
  return count > 0 ? <NewBadge count={count} variant={variant} /> : null;
}

/** Mendengarkan pesanan baru toko ini selama dashboard terbuka. */
async function LiveOrders() {
  const { store } = await requireOwner();
  return store ? <OrderLive storeId={store.id} /> : null;
}

/** Tanda Lapak PO (LapakPoMark) dengan wordmark di sebelahnya. */
export function Wordmark({
  className = "",
  compact = false,
  large = false,
  beta = true,
}: {
  className?: string;
  compact?: boolean;
  /** Ukuran sidebar: tanda dan nama lebih besar sebagai kepala panel. */
  large?: boolean;
  /** Label "BETA" di semua tampilan logo selama masa beta; ubah default ini saat rilis penuh. */
  beta?: boolean;
}) {
  return (
    <span
      className={`flex items-center ${large ? "gap-2" : "gap-1.5"} ${className}`}
    >
      <LapakPoMark
        className={`text-brand shrink-0 ${large ? "size-8" : "size-6"}`}
      />
      {compact ? (
        <span className="sr-only">Lapak PO</span>
      ) : (
        <LapakPoWordmark className={large ? "h-6" : "h-[1.125rem]"} />
      )}
      {beta && (
        <span className="border-brand/50 text-brand ml-0.5 rounded-full border px-1.5 py-px text-[0.625rem] leading-4 font-semibold tracking-[0.08em]">
          BETA
        </span>
      )}
    </span>
  );
}

async function StoreScope() {
  const { store } = await requireOwner();
  if (!store) return null;
  const h = await headers();
  const storeUrl = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}/${store.slug}`;
  return (
    <div className="mx-6 mt-6">
      <p className="text-sidebar-soft text-[0.8125rem]">Toko</p>
      <div className="-mr-2 flex items-center gap-1">
        <p className="min-w-0 flex-1 truncate text-base font-semibold">
          {store.name}
        </p>
        <CopyButton
          text={storeUrl}
          label="Salin tautan toko"
          iconOnly
          className="text-sidebar-soft hover:bg-sidebar-hover hover:text-sidebar-ink -my-2 grid size-11 shrink-0 place-items-center rounded-full transition-colors"
        />
      </div>
    </div>
  );
}

/** Kartu lime di kaki panel: jalan pintas ke halaman toko seperti yang dilihat pemesan. */
async function StoreCard() {
  const { store } = await requireOwner();
  if (!store) return null;
  return (
    <Link
      href={`/${store.slug}`}
      prefetch={false}
      target="_blank"
      rel="noopener"
      className="bg-brand text-brand-ink group relative block rounded-2xl p-4 transition-transform active:scale-[0.98]"
    >
      <span className="bg-sidebar text-sidebar-ink grid size-9 place-items-center rounded-full transition-transform group-hover:-rotate-45">
        <ArrowRight aria-hidden className="size-4" />
      </span>
      <span className="mt-6 block text-sm leading-snug font-semibold">
        Lihat toko seperti pemesan
      </span>
      <span className="mt-0.5 block truncate text-[0.8125rem] opacity-70">
        /{store.slug}
      </span>
      <span className="sr-only"> (tab baru)</span>
    </Link>
  );
}

async function StoreName() {
  const { store } = await requireOwner();
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2">
      <span className="truncate text-base font-semibold">{store?.name}</span>
      {store && (
        <Link
          href={`/${store.slug}`}
          prefetch={false}
          target="_blank"
          rel="noopener"
          className="hit-44 bg-brand text-brand-ink ml-auto inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-3.5 text-sm font-semibold"
        >
          Lihat toko
          <span className="sr-only"> (tab baru)</span>
          <ExternalLink aria-hidden className="size-3.5" />
        </Link>
      )}
    </span>
  );
}
