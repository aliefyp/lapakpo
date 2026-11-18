import { Check } from "lucide-react";
import { Reveal } from "./reveal";
import { SignupLink } from "./signup-link";

const FREE = [
  "Katalog dengan varian, add-on, dan kategori",
  "PO dan halaman pemesanan tanpa akun",
  "Pesanan, daftar pelanggan, rekap produksi, daftar antar",
  "Notifikasi pesanan baru",
  "Info bayar dan QRIS",
  "Logo dan tema toko bawaan",
];

const PRO = [
  "Beberapa PO dibuka bersamaan",
  "Ekspor Excel untuk pembukuan",
  "Fitur lanjutan lain",
];

/** Dua paket berdampingan, semuanya terbaca tanpa klik: Gratis di depan, Pro sebagai rencana. */
export function Pricing() {
  return (
    <section id="harga" aria-labelledby="harga-judul" className="scroll-mt-20">
      <h2
        id="harga-judul"
        className="max-w-[18ch] text-[clamp(1.75rem,3.6vw,3.25rem)] leading-[1.02] font-extrabold tracking-[-0.03em] text-balance"
      >
        Gratis selama masa awal
      </h2>
      <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-3">
        <Reveal className="bg-sidebar text-sidebar-ink flex flex-col justify-between gap-10 rounded-[2rem] p-6 transition-transform duration-300 motion-safe:hover:-translate-y-1 lg:col-span-7 lg:p-10">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h3 className="text-[clamp(2rem,5.6vw,4.75rem)] leading-none font-extrabold tracking-[-0.04em]">
                  Gratis
                </h3>
                <p className="mt-2 text-lg">Rp0 selama masa awal</p>
              </div>
              <SignupLink
                from="harga"
                className="bg-brand text-brand-ink hover:bg-brand/90 inline-flex h-12 shrink-0 items-center rounded-full px-6 font-semibold transition-[background-color,transform] active:scale-[0.98]"
              >
                Daftar gratis
              </SignupLink>
            </div>
            <ul className="mt-8 grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {FREE.map((item) => (
                <li key={item} className="flex gap-3 text-base leading-snug">
                  <Check
                    aria-hidden
                    className="text-brand mt-0.5 size-5 shrink-0"
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
        <Reveal
          delay={100}
          className="bg-ground flex flex-col gap-8 rounded-[2rem] p-6 transition-transform duration-300 motion-safe:hover:-translate-y-1 lg:col-span-5 lg:p-10"
        >
          <div>
            <h3 className="text-[clamp(2rem,5.6vw,4.75rem)] leading-none font-extrabold tracking-[-0.04em]">
              Pro
            </h3>
            <p className="text-ink-soft mt-2 text-lg">Segera, direncanakan</p>
            <ul className="mt-8 space-y-3">
              {PRO.map((item) => (
                <li key={item} className="flex gap-3 text-base leading-snug">
                  <Check
                    aria-hidden
                    className="text-positive mt-0.5 size-5 shrink-0"
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <p className="text-ink-soft text-base leading-relaxed">
            Isi dan harga diumumkan sebelum Pro dibuka. Yang sudah gratis
            direncanakan tetap gratis.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
