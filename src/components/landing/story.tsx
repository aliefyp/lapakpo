"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChooseFragment,
  LinkFragment,
  OrderFragment,
  PayFragment,
  PoFragment,
  RecapFragment,
  WhatsAppFragment,
} from "./fragments";

const STEPS = [
  {
    title: "Buat PO",
    body: "Pilih produk, atur kuota, tanggal kirim, dan batas tutup. PO menutup sendiri tepat waktu.",
    Fragment: PoFragment,
    tone: "bg-brand-soft",
  },
  {
    title: "Bagikan satu link",
    body: "Taruh di bio Instagram atau kirim lewat chat. Satu link yang sama buat semua pemesan.",
    Fragment: LinkFragment,
    tone: "bg-tile-3",
  },
  {
    title: "Pemesan memilih produk",
    body: "Pemesan buka link, pilih produk, isi nama dan nomor WhatsApp, lalu pilih ambil sendiri atau diantar. Tanpa akun, secepat ngetik chat.",
    Fragment: ChooseFragment,
    tone: "bg-brand-soft",
  },
  {
    title: "Pesanan tercatat, kuota berkurang",
    body: "Pesanan langsung muncul di halaman pesananmu, dan HP-mu berbunyi kalau notifikasi sudah diaktifkan. Kuota berkurang sendiri, dan produk yang habis tidak bisa dipesan lagi.",
    Fragment: OrderFragment,
    tone: "bg-tile-3",
  },
  {
    title: "WhatsApp jadi penghubung",
    body: "Pemesan ketuk satu tombol untuk mengirim ringkasan pesanan ke WhatsApp-mu, jadi kamu tetap bisa ngobrol dan konfirmasi di sana. Pencatatannya ada di Lapak PO.",
    Fragment: WhatsAppFragment,
    tone: "bg-brand-soft",
  },
  {
    title: "Konfirmasi dan tandai lunas",
    body: "Konfirmasi dan ongkir diobrolkan di chat. Begitu pemesan bayar, tandai lunas dengan satu ketukan.",
    Fragment: PayFragment,
    tone: "bg-tile-3",
  },
  {
    title: "Rekap siap",
    body: "Total produksi dan daftar antar dijumlahkan dari semua pesanan. Tinggal salin, atau bagikan ke tim dapur dan kurir.",
    Fragment: RecapFragment,
    tone: "bg-brand-soft",
  },
] as const;

/**
 * Cerita tujuh langkah yang mengikuti scroll: teks bergulir di kiri, potongan tampilan produk
 * menempel di kanan dan berganti saat langkahnya berada di tengah layar. Semua teks selalu
 * terbaca; di HP tiap langkah membawa potongan tampilannya sendiri.
 */
export function Story() {
  const [active, setActive] = useState(0);
  const steps = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting)
            setActive(Number((entry.target as HTMLElement).dataset.i));
        }
      },
      { rootMargin: "-42% 0px -42% 0px" },
    );
    steps.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <section
      id="cara-kerja"
      aria-labelledby="cara-kerja-judul"
      className="scroll-mt-32"
    >
      <h2
        id="cara-kerja-judul"
        className="max-w-[20ch] text-[clamp(1.75rem,3.6vw,3.25rem)] leading-[1.02] font-extrabold tracking-[-0.03em] text-balance"
      >
        Alur lengkap, dari PO sampai rekap
      </h2>
      <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-14">
        <ol className="min-w-0 lg:col-span-5">
          {STEPS.map((step, i) => (
            <li
              key={step.title}
              data-i={i}
              ref={(el) => {
                steps.current[i] = el;
              }}
              className={`flex min-w-0 flex-col justify-center py-6 transition-opacity duration-300 lg:min-h-[40svh] ${i === active ? "lg:opacity-100" : "lg:opacity-70"}`}
            >
              <h3 className="flex items-center gap-3 text-2xl font-extrabold tracking-[-0.02em]">
                <span
                  aria-hidden
                  className={`hidden size-3 rounded-full transition-colors lg:block ${i === active ? "bg-brand outline-ink outline-2 -outline-offset-2" : "bg-transparent"}`}
                />
                {step.title}
              </h3>
              <p className="mt-3 max-w-[42ch] text-lg leading-relaxed">
                {step.body}
              </p>
              <div
                className={`${step.tone} mt-6 flex justify-center rounded-[2rem] px-4 py-8 lg:hidden`}
              >
                <step.Fragment />
              </div>
            </li>
          ))}
        </ol>
        <div className="hidden lg:col-span-7 lg:block">
          <div className="sticky top-24 h-[34rem]">
            {STEPS.map((step, i) => (
              <div
                key={step.title}
                aria-hidden={i !== active}
                className={`lp-fade absolute inset-0 grid place-items-center rounded-[2rem] ${step.tone} ${i === active ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`}
              >
                <step.Fragment />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
