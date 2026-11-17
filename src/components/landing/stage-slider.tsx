"use client";

import { useState } from "react";
import {
  LinkFragment,
  OrderFragment,
  PoFragment,
  RecapFragment,
} from "./fragments";

const STAGES = [
  {
    name: "Buat PO",
    clause: "Atur menu, kuota, tanggal kirim.",
    Fragment: PoFragment,
  },
  {
    name: "Bagikan link",
    clause: "Bagikan satu link ke bio dan chat.",
    Fragment: LinkFragment,
  },
  {
    name: "Pesanan masuk",
    clause: "Pesanan masuk, kuota ikut berkurang.",
    Fragment: OrderFragment,
  },
  {
    name: "Rekap produksi",
    clause: "Salin rekap produksi ke WhatsApp.",
    Fragment: RecapFragment,
  },
] as const;

/**
 * Empat tahap dari membuat PO sampai rekap, digerakkan satu penggeser (dan tombol panah). Isi
 * kalimat dan potongan tampilan produk berganti bersama; tanpa skrip tahap pertama tetap terbaca.
 */
export function StageSlider() {
  const [stage, setStage] = useState(0);
  const { clause, Fragment } = STAGES[stage];
  return (
    <section
      id="cara-kerja"
      aria-labelledby="cara-kerja-judul"
      className="grid scroll-mt-6 overflow-hidden rounded-[2rem] lg:min-h-[44rem] lg:grid-cols-2"
    >
      <div className="bg-brand-soft order-1 flex items-center justify-center px-4 py-10 lg:order-2 lg:px-10">
        <div key={stage} className="lp-swap flex w-full justify-center">
          <Fragment />
        </div>
      </div>
      <div className="bg-sidebar text-sidebar-ink order-2 flex flex-col justify-between gap-10 px-6 py-8 lg:order-1 lg:px-12 lg:py-12">
        <div>
          <h2
            id="cara-kerja-judul"
            className="text-2xl font-bold tracking-[-0.02em] lg:text-3xl"
          >
            Dari PO sampai rekap, empat langkah
          </h2>
          <h3
            key={stage}
            aria-live="polite"
            className="lp-swap mt-6 max-w-[22ch] text-[clamp(1.75rem,3.6vw,3.25rem)] leading-[1.04] font-extrabold tracking-[-0.03em]"
          >
            {clause}
          </h3>
        </div>
        <div>
          <div className="relative">
            <div
              aria-hidden
              className="bg-sidebar-hover absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full"
            />
            <div
              aria-hidden
              className="bg-sidebar-ink absolute top-1/2 left-0 h-2 -translate-y-1/2 rounded-full transition-[width] duration-200"
              style={{
                width: `calc(16px + (100% - 32px) * ${stage / (STAGES.length - 1)})`,
              }}
            />
            <input
              type="range"
              aria-label="Tahap cara kerja"
              aria-valuetext={STAGES[stage].name}
              min={0}
              max={STAGES.length - 1}
              step={1}
              value={stage}
              onChange={(e) => setStage(Number(e.target.value))}
              className="lp-range relative"
            />
          </div>
          <ol className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-base lg:grid-cols-4">
            {STAGES.map((s, i) => (
              <li key={s.name}>
                <button
                  type="button"
                  onClick={() => setStage(i)}
                  aria-current={i === stage ? "step" : undefined}
                  className={`min-h-11 text-left font-semibold transition-colors ${i === stage ? "text-sidebar-ink" : "text-sidebar-soft hover:text-sidebar-ink"}`}
                >
                  {s.name}
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
