"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarRange, LayoutDashboard, Package, Store } from "lucide-react";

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
    href: "/dashboard/toko",
    label: "Toko",
    icon: Store,
    match: (p: string) => p.startsWith("/dashboard/toko"),
  },
];

/** Navigasi samping owner di layar lebar. */
export function OwnerSideNav() {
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
export function OwnerNav() {
  const pathname = usePathname();
  const isForm =
    /\/(baru|ubah)$/.test(pathname) ||
    /\/(pesanan|menu|addon|kategori)\/[0-9a-f-]{36}$/.test(pathname) ||
    /\/invoice$/.test(pathname);
  if (isForm) return null;
  return (
    <nav
      aria-label="Menu owner"
      className="border-line bg-ground fixed inset-x-0 bottom-0 z-30 border-t pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-4">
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
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                    active ? "bg-brand text-brand-ink" : ""
                  }`}
                >
                  <Icon aria-hidden className="size-5" strokeWidth={1.75} />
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
