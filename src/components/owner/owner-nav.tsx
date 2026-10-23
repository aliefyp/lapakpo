"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarRange,
  ClipboardList,
  Store,
  UtensilsCrossed,
} from "lucide-react";

const ITEMS = [
  {
    href: "/dashboard",
    label: "Pesanan",
    icon: ClipboardList,
    match: (p: string) => p === "/dashboard",
  },
  {
    href: "/dashboard/po",
    label: "PO",
    icon: CalendarRange,
    match: (p: string) => p.startsWith("/dashboard/po"),
  },
  {
    href: "/dashboard/menu",
    label: "Menu",
    icon: UtensilsCrossed,
    match: (p: string) => p.startsWith("/dashboard/menu"),
  },
  {
    href: "/dashboard/toko",
    label: "Toko",
    icon: Store,
    match: (p: string) => p.startsWith("/dashboard/toko"),
  },
];

/** Navigasi bawah owner. Disembunyikan di halaman form yang punya tombol simpan menempel. */
export function OwnerNav() {
  const pathname = usePathname();
  const isForm = /\/(baru|[0-9a-f-]{36})$/.test(pathname);
  if (isForm) return null;
  return (
    <nav
      aria-label="Menu owner"
      className="border-line bg-ground fixed inset-x-0 bottom-0 z-30 border-t pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-4">
        {ITEMS.map(({ href, label, icon: Icon, match }) => {
          const active = match(pathname);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${
                  active ? "text-ink" : "text-ink-soft"
                }`}
              >
                <Icon
                  aria-hidden
                  className={`size-6 ${active ? "stroke-[2.5]" : ""}`}
                />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
