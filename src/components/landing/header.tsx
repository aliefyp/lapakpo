import Link from "next/link";
import { LapakPoMark, LapakPoWordmark } from "@/components/brand-mark";
import { SignupLink } from "./signup-link";

export const NAV = [
  ["Cara kerja", "#cara-kerja"],
  ["Cocok untuk", "#cocok-untuk"],
  ["Fitur", "#fitur"],
  ["Harga", "#harga"],
  ["Tanya jawab", "#tanya-jawab"],
] as const;

/** Bilah atas yang menempel: wordmark (huruf "po" ber-tinta supaya kontras), pintasan, dan dua aksi. */
export function SiteHeader() {
  return (
    <div className="bg-frame sticky top-0 z-40">
      <a
        href="#konten"
        className="bg-ink text-ground absolute top-2 left-4 z-50 -translate-y-24 rounded-full px-4 py-2 text-sm font-semibold focus:translate-y-0"
      >
        Lewati ke konten
      </a>
      <nav
        aria-label="Utama"
        className="mx-auto flex h-16 w-full max-w-[84rem] items-center justify-between gap-4 px-4 lg:px-6"
      >
        <Link
          href="/"
          aria-label="Lapak PO, ke atas"
          className="text-ink flex min-h-11 items-center gap-1.5"
        >
          <LapakPoMark className="text-ink size-6" />
          <LapakPoWordmark className="h-[1.125rem]" poClassName="text-ink" />
        </Link>
        <ul className="text-ink hidden items-center gap-1 text-sm font-semibold lg:flex">
          {NAV.map(([label, href]) => (
            <li key={href}>
              <a
                href={href}
                className="hover:bg-ink/5 inline-flex min-h-11 items-center rounded-full px-3 transition-colors"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
        <span className="flex items-center gap-1">
          <Link
            href="/masuk"
            className="text-ink hover:bg-ink/5 inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold transition-colors"
          >
            Masuk
          </Link>
          <SignupLink
            from="header"
            className="bg-brand text-brand-ink hover:bg-brand/85 inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold transition-[background-color,transform] active:scale-[0.97]"
          >
            Daftar gratis
          </SignupLink>
        </span>
      </nav>
      {/* Garis progres baca: tumbuh sejalan scroll (hanya di browser yang mendukung). */}
      <span
        aria-hidden
        className="lp-progress bg-ink absolute inset-x-0 bottom-0 h-[3px] origin-left [transform:scaleX(0)]"
      />
    </div>
  );
}
