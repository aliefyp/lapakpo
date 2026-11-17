import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LapakPoMark, LapakPoWordmark } from "@/components/brand-mark";
import { Attribution } from "@/components/attribution";
import { NAV } from "./header";
import { Reveal } from "./reveal";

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
              Tokonya kami siapkan. Lengkapi nama dan nomor WhatsApp, lalu buat
              PO pertama Anda.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:col-span-5">
          <div className="relative aspect-[3/4] overflow-hidden rounded-[2rem] lg:mt-10">
            <Image
              src="/landing/kue-cempaka.jpg"
              alt="Penjual kue di pasar menata dagangannya"
              fill
              sizes="(min-width: 1024px) 20vw, 45vw"
              className="object-cover object-[40%_30%]"
            />
          </div>
          <div className="relative aspect-[3/4] overflow-hidden rounded-[2rem]">
            <Image
              src="/landing/kue-buah.jpg"
              alt="Dua penjual kue dan buah mendayung perahu di pasar terapung"
              fill
              sizes="(min-width: 1024px) 20vw, 45vw"
              className="object-cover object-[45%_50%]"
            />
          </div>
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
        <p className="mt-12 text-center">
          <Link
            href="/kredit"
            className="text-sidebar-soft hover:text-sidebar-ink inline-flex min-h-11 items-center text-sm underline underline-offset-2"
          >
            Kredit foto
          </Link>
        </p>
        <Attribution tone="dark" />
      </footer>
    </div>
  );
}
