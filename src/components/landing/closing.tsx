import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LapakPoMark, LapakPoWordmark } from "@/components/brand-mark";
import { Attribution } from "@/components/attribution";
import { NAV } from "./hero";
import { Reveal } from "./reveal";
import { Scallop } from "./scallop";

const CREDITS = [
  ["Dimsum", "Pijri Paijar", "CC BY-SA 4.0"],
  ["Kue lapis", "Shitadevi", "CC BY-SA 4.0"],
  ["Nastar", "Wiki Farazi", "CC0"],
  ["Risoles", "Supardisahabu", "CC BY-SA 4.0"],
] as const;

/** Ajakan penutup: satu kalimat besar dan satu tombol, di atas pita lime bertepi gelombang. */
export function FinalCta() {
  return (
    <section aria-labelledby="penutup">
      <Reveal className="bg-brand text-brand-ink relative rounded-t-[2rem] px-6 pt-12 pb-14 lg:px-14 lg:pt-20 lg:pb-20">
        <h2
          id="penutup"
          className="text-[clamp(2rem,5.6vw,4.75rem)] leading-[1] font-extrabold tracking-[-0.035em]"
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
      <Scallop radius={18} className="text-brand" />
    </section>
  );
}

export function SiteFooter() {
  return (
    <>
      <footer className="bg-sidebar text-sidebar-ink mt-16 rounded-t-[2rem] px-6 pt-12 pb-8 lg:px-14 lg:pt-16">
        <div className="flex items-end gap-3 lg:gap-5">
          <LapakPoMark className="text-brand size-[clamp(3.5rem,11vw,9rem)] shrink-0" />
          <LapakPoWordmark className="h-[clamp(2.75rem,9vw,7.5rem)]" />
        </div>
        <div className="mt-12 grid gap-10 lg:grid-cols-12">
          <nav aria-label="Pintasan" className="lg:col-span-8">
            <ul className="grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-5">
              {NAV.map(([label, href]) => (
                <li key={href}>
                  <a
                    href={href}
                    className="text-sidebar-soft hover:text-sidebar-ink inline-flex min-h-11 items-center text-sm transition-colors"
                  >
                    {label}
                  </a>
                </li>
              ))}
              <li>
                <Link
                  href="/masuk"
                  className="text-sidebar-soft hover:text-sidebar-ink inline-flex min-h-11 items-center text-sm transition-colors"
                >
                  Masuk
                </Link>
              </li>
            </ul>
          </nav>
          <p className="text-sidebar-soft text-sm lg:col-span-4">
            Foto:{" "}
            {CREDITS.map(([title, creator, licence], i) => (
              <span key={title}>
                {title} oleh {creator} ({licence}, Wikimedia Commons)
                {i < CREDITS.length - 1 ? "; " : "."}
              </span>
            ))}
          </p>
        </div>
      </footer>
      <Attribution />
    </>
  );
}
