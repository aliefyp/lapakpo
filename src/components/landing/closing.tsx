import Link from "next/link";
import { ArrowRight, ArrowUp } from "lucide-react";
import { LapakPoWordmark } from "@/components/brand-mark";
import { Attribution } from "@/components/attribution";
import { NAV } from "./header";
import { PeopleCollage } from "./people";
import { Blob, Disc, HalfDisc, Ring, Sparkle } from "./shapes";
import { Reveal } from "./reveal";
import { SignupLink } from "./signup-link";

/** Ajakan penutup: kalimat besar dan satu tombol di blok lime, dengan dua foto penjual di sisi kanan. */
export function FinalCta() {
  return (
    <section aria-labelledby="penutup">
      <Reveal className="bg-brand text-brand-ink grid gap-10 overflow-hidden rounded-[2rem] p-6 lg:grid-cols-12 lg:items-center lg:gap-6 lg:p-14">
        <div className="lg:col-span-7">
          <h2
            id="penutup"
            className="max-w-[16ch] text-[clamp(2rem,5.6vw,4.75rem)] leading-[1] font-extrabold tracking-[-0.035em] text-balance"
          >
            Siap berhenti merekap dari chat?
          </h2>
          <div className="mt-8 flex flex-col items-start gap-4 lg:mt-10">
            <SignupLink
              from="penutup"
              className="bg-accent text-accent-ink hover:bg-accent/90 inline-flex h-14 items-center gap-3 rounded-full pr-2 pl-7 text-base font-semibold transition-[background-color,transform] active:scale-[0.98]"
            >
              Daftar gratis dengan Google
              <span className="bg-brand text-brand-ink grid size-10 place-items-center rounded-full">
                <ArrowRight aria-hidden className="size-5" />
              </span>
            </SignupLink>
            <p className="max-w-[46ch] text-base">
              Tokomu kami siapkan. Isi nama toko dan nomor WhatsApp-mu, tambah
              produk, lalu buka PO pertamamu.
            </p>
          </div>
        </div>
        <div className="lg:col-span-5">
          <PeopleCollage />
        </div>
      </Reveal>
    </section>
  );
}

/** Tumpukan bentuk di dasar footer: ukuran dan warna beragam, melompat kecil saat disentuh kursor. */
const PILE = [
  [Disc, "text-brand", "w-10", "-4deg"],
  [HalfDisc, "text-tile-3", "w-14", "3deg"],
  [Blob, "text-tile-1", "w-12", "8deg"],
  [Ring, "text-ground", "w-9", "-6deg"],
  [Disc, "text-tile-1", "w-8", "0deg"],
  [HalfDisc, "text-brand", "w-16", "-3deg"],
  [Sparkle, "text-ground", "w-7", "10deg"],
  [Blob, "text-brand", "w-10", "-8deg"],
  [Disc, "text-tile-3", "w-12", "4deg"],
  [Ring, "text-brand", "w-10", "6deg"],
  [HalfDisc, "text-tile-1", "w-12", "-5deg"],
  [Disc, "text-ground", "w-8", "0deg"],
  [Blob, "text-tile-3", "w-9", "7deg"],
  [HalfDisc, "text-ground", "w-14", "2deg"],
] as const;

/**
 * Footer: kalimat singkat dan tautan di atas, lalu kata "lapakpo" raksasa yang terpotong di tepi
 * bawah dengan tumpukan bentuk ceria di depannya (ide dari footer.design: kata merek raksasa dan
 * tumpukan bentuk). Bentuknya melompat kecil saat disentuh kursor.
 */
export function SiteFooter() {
  const link =
    "text-sidebar-soft hover:text-sidebar-ink inline-flex min-h-11 items-center text-base transition-colors";
  return (
    <div className="bg-sidebar text-sidebar-ink mt-32 overflow-hidden lg:mt-52">
      <footer className="mx-auto w-full max-w-[84rem] px-4 pt-16 lg:px-6 lg:pt-24">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="max-w-[18ch] text-[clamp(1.75rem,3.6vw,3.25rem)] leading-[1.05] font-extrabold tracking-[-0.03em] text-balance">
              Pesanan rapi, rekap otomatis.
            </p>
            <SignupLink
              from="footer"
              className="group bg-brand text-brand-ink hover:bg-brand/90 mt-8 inline-flex h-12 items-center gap-2 rounded-full px-6 font-semibold transition-[background-color,transform] active:scale-[0.98]"
            >
              Daftar gratis
              <ArrowRight
                aria-hidden
                className="size-4 transition-transform duration-300 motion-safe:group-hover:translate-x-1"
              />
            </SignupLink>
          </div>
          <nav
            aria-label="Pintasan"
            className="grid grid-cols-2 gap-8 lg:col-span-4 lg:col-start-9"
          >
            <ul className="space-y-1">
              {NAV.map(([label, href]) => (
                <li key={href}>
                  <a href={href} className={link}>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
            <ul className="space-y-1">
              <li>
                <Link href="/masuk" className={link}>
                  Masuk
                </Link>
              </li>
              <li>
                <SignupLink from="footer" className={link}>
                  Daftar gratis
                </SignupLink>
              </li>
              <li>
                <Link href="/contoh" className={link}>
                  Contoh toko
                </Link>
              </li>
              <li>
                <Link href="/privasi" className={link}>
                  Privasi
                </Link>
              </li>
              <li>
                <Link href="/ketentuan" className={link}>
                  Ketentuan
                </Link>
              </li>
              <li>
                <Link href="/kredit" className={link}>
                  Kredit foto
                </Link>
              </li>
            </ul>
          </nav>
        </div>

        <div className="text-sidebar-soft mt-14 flex flex-wrap items-center justify-between gap-x-6 text-sm">
          <Attribution tone="dark" bare />
          <a
            href="#top"
            className="hover:text-sidebar-ink group inline-flex min-h-11 items-center gap-2 transition-colors"
          >
            Kembali ke atas
            <ArrowUp
              aria-hidden
              className="size-4 transition-transform duration-300 motion-safe:group-hover:-translate-y-1"
            />
          </a>
        </div>
      </footer>

      <div
        aria-hidden
        className="mx-auto mt-8 w-full max-w-[84rem] px-4 select-none lg:px-6"
      >
        {/* Kotak setinggi ~78% kata merek: bagian bawahnya terpotong, bentuk-bentuk duduk di dasarnya. */}
        <div className="relative aspect-[611/150] overflow-hidden">
          <LapakPoWordmark className="absolute top-0 left-0 h-auto w-full" />
          <ul className="absolute inset-x-0 bottom-0 flex items-end justify-center gap-1 lg:gap-2">
            {PILE.map(([Shape, color, width, rot], i) => (
              <li
                key={i}
                className="lp-hop -mb-3 shrink-0"
                style={
                  {
                    "--lp-rot": rot,
                    "--lp-hop": `${10 + (i % 4) * 4}px`,
                  } as React.CSSProperties
                }
              >
                <Shape className={`${color} ${width} max-lg:w-8`} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
