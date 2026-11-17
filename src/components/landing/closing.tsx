import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LapakPoMark, LapakPoWordmark } from "@/components/brand-mark";
import { Attribution } from "@/components/attribution";
import { NAV } from "./header";
import { Reveal } from "./reveal";

const CREDITS = [
  ["Dimsum", "Pijri Paijar", "CC BY-SA 4.0"],
  ["Kue lapis", "Shitadevi", "CC BY-SA 4.0"],
  ["Kaos", "Christian Heilmann", "CC BY 2.0"],
  ["Camilan Tokyo", "Basile Morin", "CC BY-SA 4.0"],
  ["Gerabah", "Igor Ovsyannykov", "CC0"],
] as const;

/** Ajakan penutup: satu kalimat besar dan satu tombol pada blok lime datar. */
export function FinalCta() {
  return (
    <section aria-labelledby="penutup">
      <Reveal className="bg-brand text-brand-ink rounded-[2rem] px-6 py-14 lg:px-14 lg:py-24">
        <h2
          id="penutup"
          className="max-w-[16ch] text-[clamp(2rem,5.6vw,4.75rem)] leading-[1] font-extrabold tracking-[-0.035em] text-balance"
        >
          Siap berhenti merekap dari chat?
        </h2>
        <div className="mt-8 flex flex-col items-start gap-4 lg:mt-10">
          <Link
            href="/masuk"
            className="bg-accent text-accent-ink hover:bg-accent/90 inline-flex h-14 items-center gap-3 rounded-full pr-2 pl-7 text-base font-semibold transition-[background-color,transform] active:scale-[0.98]"
          >
            Daftar gratis dengan Google
            <span className="bg-brand text-brand-ink grid size-10 place-items-center rounded-full">
              <ArrowRight aria-hidden className="size-5" />
            </span>
          </Link>
          <p className="max-w-[46ch] text-base">
            Tokonya kami siapkan. Lengkapi nama dan nomor WhatsApp, lalu buat PO
            pertama Anda.
          </p>
        </div>
      </Reveal>
    </section>
  );
}

/** Footer biasa: merek dan satu kalimat, dua kelompok tautan, lalu atribusi dan kredit foto. */
export function SiteFooter() {
  return (
    <div className="bg-sidebar text-sidebar-ink mt-24 lg:mt-32">
      <footer className="mx-auto w-full max-w-[84rem] px-4 pt-14 lg:px-6 lg:pt-20">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="flex items-center gap-2">
              <LapakPoMark className="text-brand size-8" />
              <LapakPoWordmark className="h-6" />
            </p>
            <p className="text-sidebar-soft mt-4 max-w-[34ch] text-base leading-relaxed">
              Pre-order rapi untuk UMKM: satu link toko, kuota, dan rekap.
              WhatsApp tetap rumah Anda.
            </p>
          </div>
          <nav
            aria-label="Pintasan"
            className="grid grid-cols-2 gap-8 lg:col-span-4 lg:col-start-7"
          >
            <ul className="space-y-1">
              {NAV.map(([label, href]) => (
                <li key={href}>
                  <a
                    href={href}
                    className="text-sidebar-soft hover:text-sidebar-ink inline-flex min-h-11 items-center text-base transition-colors"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
            <ul className="space-y-1">
              <li>
                <Link
                  href="/masuk"
                  className="text-sidebar-soft hover:text-sidebar-ink inline-flex min-h-11 items-center text-base transition-colors"
                >
                  Masuk
                </Link>
              </li>
              <li>
                <Link
                  href="/masuk"
                  className="text-sidebar-soft hover:text-sidebar-ink inline-flex min-h-11 items-center text-base transition-colors"
                >
                  Daftar gratis
                </Link>
              </li>
            </ul>
          </nav>
        </div>
        <p className="text-sidebar-soft mt-12 text-sm leading-relaxed">
          Foto dari Wikimedia Commons:{" "}
          {CREDITS.map(([title, creator, licence], i) => (
            <span key={title}>
              {title} oleh {creator} ({licence})
              {i < CREDITS.length - 1 ? "; " : "."}
            </span>
          ))}
        </p>
        <Attribution tone="dark" />
      </footer>
    </div>
  );
}
