import Link from "next/link";
import type { LucideIcon } from "lucide-react";

/**
 * Tab tampilan di dalam satu halaman (papan pesanan, halaman Menu): garis bawah dan ikon, tidak
 * pernah berbentuk pil. Pil dipakai filter; uji pengguna menunjukkan keduanya tertukar bila mirip.
 */
export function ViewTabs({
  label,
  items,
  className = "",
}: {
  label: string;
  items: {
    key: string;
    label: string;
    href: string;
    icon: LucideIcon;
    current: boolean;
  }[];
  className?: string;
}) {
  return (
    <div
      className={`bg-frame border-line sticky top-0 z-10 border-b ${className}`}
    >
      <nav
        aria-label={label}
        className="flex [scrollbar-width:none] gap-5 overflow-x-auto sm:gap-6"
      >
        {items.map(({ key, label, href, icon: Icon, current }) => (
          <Link
            key={key}
            aria-current={current ? "page" : undefined}
            href={href}
            scroll={false}
            className={`relative flex h-12 shrink-0 items-center gap-2 rounded-sm text-[0.9375rem] font-semibold whitespace-nowrap transition-colors after:absolute after:inset-x-0 after:-bottom-px after:h-[3px] after:rounded-full focus-visible:[outline-offset:-2px] ${
              current
                ? "text-ink after:bg-ink"
                : "text-ink-soft hover:text-ink hover:after:bg-control after:bg-transparent"
            }`}
          >
            <Icon
              aria-hidden
              className="hidden size-[1.125rem] sm:block"
              strokeWidth={2}
            />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
