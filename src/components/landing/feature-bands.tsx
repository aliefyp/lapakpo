"use client";

import { useState } from "react";

const FEATURES = [
  {
    sentence: "Kuota habis, tombol pesan ikut mati.",
    result:
      "Pemesan tidak bisa memesan melebihi sisa. Anda tetap bisa mencatat pesanan manual.",
    tone: "bg-tile-1",
    on: true,
  },
  {
    sentence: "PO tutup sendiri di batas tutup.",
    result:
      "Tidak ada pesanan masuk setelah waktu yang Anda tentukan, tanpa perlu dijaga.",
    tone: "bg-tile-2",
    on: false,
  },
  {
    sentence: "Pesanan dari chat tinggal dicatat.",
    result:
      "Satu form untuk pesanan lewat WhatsApp, lengkap dengan add-on, ongkir, dan diskon.",
    tone: "bg-tile-3",
    on: false,
  },
  {
    sentence: "Rekap produksi siap disalin ke WhatsApp.",
    result:
      "Total tiap menu dan daftar antar dihitung dari pesanan yang sudah masuk.",
    tone: "bg-tile-4",
    on: true,
  },
  {
    sentence: "Pesanan baru langsung berbunyi di HP.",
    result:
      "Notifikasi push dan daftar pesanan diperbarui tanpa perlu muat ulang.",
    tone: "bg-brand",
    on: false,
  },
] as const;

/**
 * Lima hal yang dikerjakan Lapak PO, masing-masing satu kalimat dengan saklar. Saklar menyala:
 * pita berwarna dan akibatnya terbuka. Dua pita menyala sejak awal.
 */
export function FeatureBands() {
  const [on, setOn] = useState<boolean[]>(FEATURES.map((f) => f.on));
  return (
    <section id="fitur" aria-labelledby="fitur-judul" className="scroll-mt-6">
      <h2
        id="fitur-judul"
        className="text-[clamp(1.75rem,3.6vw,3.25rem)] leading-[1.02] font-extrabold tracking-[-0.03em]"
      >
        Yang Lapak PO kerjakan untuk Anda
      </h2>
      <ul className="mt-6 overflow-hidden rounded-[2rem]">
        {FEATURES.map((feature, i) => {
          const active = on[i];
          return (
            <li
              key={feature.sentence}
              className={`px-5 py-5 transition-colors duration-300 lg:px-10 lg:py-7 ${active ? feature.tone : "bg-ground"}`}
            >
              <div className="flex min-h-[5.5rem] items-center gap-4 lg:min-h-[6.5rem]">
                <p
                  className={`min-w-0 flex-1 text-[clamp(1.375rem,3vw,2.75rem)] leading-[1.1] font-bold tracking-[-0.02em] transition-colors duration-300 ${active ? "text-ink" : "text-ink-soft"}`}
                >
                  {feature.sentence}
                </p>
                <button
                  type="button"
                  role="switch"
                  aria-checked={active}
                  aria-label={feature.sentence}
                  onClick={() =>
                    setOn((prev) => prev.map((v, j) => (j === i ? !v : v)))
                  }
                  className="relative grid h-11 w-[4.5rem] shrink-0 place-items-center"
                >
                  <span
                    aria-hidden
                    className={`h-8 w-14 rounded-full transition-colors duration-200 ${active ? "bg-sidebar" : "bg-active"}`}
                  />
                  <span
                    aria-hidden
                    className={`absolute top-1/2 left-[0.875rem] size-6 -translate-y-1/2 rounded-full transition-[transform,background-color] duration-200 ${active ? "bg-brand translate-x-6" : "bg-ground"}`}
                  />
                </button>
              </div>
              <div
                className={`grid transition-[grid-template-rows,opacity] duration-300 ${active ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
              >
                <p className="overflow-hidden text-base leading-relaxed lg:text-lg">
                  <span className="block max-w-[52ch] pb-1">
                    {feature.result}
                  </span>
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
