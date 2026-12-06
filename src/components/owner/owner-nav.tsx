"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarRange,
  ChartColumn,
  LayoutDashboard,
  Package,
  Store,
  Users,
} from "lucide-react";
import { countBadge } from "@/lib/domain/format";

// Pesanan tidak punya menu sendiri: selalu dibuka dari Pre Order-nya.
const ITEMS = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    match: (p: string) => p === "/dashboard",
  },
  {
    href: "/dashboard/po",
    label: "Pre Order",
    icon: CalendarRange,
    match: (p: string) =>
      p.startsWith("/dashboard/po") || p.startsWith("/dashboard/pesanan"),
  },
  {
    href: "/dashboard/menu",
    label: "Menu",
    icon: Package,
    match: (p: string) => p.startsWith("/dashboard/menu"),
  },
  {
    href: "/dashboard/pelanggan",
    label: "Pelanggan",
    icon: Users,
    match: (p: string) => p.startsWith("/dashboard/pelanggan"),
  },
  {
    href: "/dashboard/laporan",
    label: "Laporan",
    icon: ChartColumn,
    match: (p: string) => p.startsWith("/dashboard/laporan"),
  },
  {
    href: "/dashboard/toko",
    label: "Toko",
    icon: Store,
    match: (p: string) => p.startsWith("/dashboard/toko"),
  },
];

const PO_HREF = "/dashboard/po";

/** Penanda jumlah pesanan baru; teks bacanya ikut dibaca pembaca layar. */
export function NewBadge({
  count,
  variant,
}: {
  count: number;
  variant: "side" | "bottom";
}) {
  return (
    <>
      <span
        aria-hidden
        className={
          variant === "side"
            ? "bg-brand text-brand-ink ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-semibold tabular-nums"
            : "bg-danger absolute -top-1 -right-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[0.6875rem] leading-none font-semibold text-white tabular-nums"
        }
      >
        {countBadge(count)}
      </span>
      <span className="sr-only"> ({count} pesanan baru)</span>
    </>
  );
}

/** Navigasi samping owner di layar lebar. */
export function OwnerSideNav({ badge }: { badge?: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Menu owner" className="px-3">
      <ul className="flex flex-col gap-1">
        {ITEMS.map(({ href, label, icon: Icon, match }) => {
          const active = match(pathname);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex h-11 items-center gap-3 rounded-full px-4 text-sm transition-colors ${
                  active
                    ? "bg-brand text-brand-ink font-semibold"
                    : "text-sidebar-soft hover:text-sidebar-ink hover:bg-sidebar-hover"
                }`}
              >
                <Icon aria-hidden className="size-4" strokeWidth={1.75} />
                {label}
                {href === PO_HREF && badge}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Navigasi bawah owner di HP. Disembunyikan di halaman form yang punya tombol simpan menempel,
 * dan di invoice supaya tidak menutupi kertasnya.
 */
export function OwnerNav({ badge }: { badge?: React.ReactNode }) {
  const pathname = usePathname();
  const isForm =
    /\/(baru|ubah)$/.test(pathname) ||
    /\/(pesanan|menu|addon|kategori|pelanggan)\/[0-9a-f-]{36}$/.test(
      pathname,
    ) ||
    /\/invoice$/.test(pathname);
  if (isForm) return null;
  return (
    <nav
      aria-label="Menu owner"
      className="border-line bg-ground fixed inset-x-0 bottom-0 z-30 border-t pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul
        className="mx-auto grid max-w-lg"
        // Satu kolom per item, supaya item baru tidak turun ke baris kedua (dan menutupi konten).
        style={{
          gridTemplateColumns: `repeat(${ITEMS.length}, minmax(0, 1fr))`,
        }}
      >
        {ITEMS.map(({ href, label, icon: Icon, match }) => {
          const active = match(pathname);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-xs ${
                  active ? "text-ink font-semibold" : "text-ink-soft"
                }`}
              >
                <span
                  className={`relative flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                    active ? "bg-brand text-brand-ink" : ""
                  }`}
                >
                  <Icon aria-hidden className="size-5" strokeWidth={1.75} />
                  {href === PO_HREF && badge}
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
