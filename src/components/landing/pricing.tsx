"use client";

import Link from "next/link";
import { useState } from "react";

const PLANS = [
  {
    name: "Gratis",
    figure: "Rp0",
    period: "selama masa awal",
    body: "Katalog dengan varian, add-on, dan kategori. PO dan checkout pemesan, pesanan, daftar pelanggan, rekap produksi, dan daftar antar. Notifikasi pesanan baru, info bayar dan QRIS, serta tema bawaan.",
    action: "Daftar gratis",
  },
  {
    name: "Pro",
    figure: "Segera",
    period: "direncanakan",
    body: "Untuk toko yang makin ramai: beberapa PO dibuka bersamaan, ekspor Excel untuk pembukuan, dan fitur lanjutan lain. Isi dan harga diumumkan sebelum Pro dibuka, dan yang sudah gratis direncanakan tetap gratis.",
    action: "Mulai gratis dulu",
  },
] as const;

/** Dua paket sebagai daftar nama; angka dan isi di kanan berganti mengikuti nama yang dipilih. */
export function Pricing() {
  const [selected, setSelected] = useState(0);
  const plan = PLANS[selected];
  return (
    <section
      id="harga"
      aria-labelledby="harga-judul"
      className="bg-ground scroll-mt-6 rounded-[2rem] px-5 py-10 lg:px-12 lg:py-16"
    >
      <h2
        id="harga-judul"
        className="text-[clamp(1.75rem,3.6vw,3.25rem)] leading-[1.02] font-extrabold tracking-[-0.03em]"
      >
        Mulai gratis, Pro menyusul
      </h2>
      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        <ul
          role="tablist"
          aria-label="Paket"
          className="space-y-1 lg:col-span-6"
        >
          {PLANS.map((p, i) => (
            <li key={p.name}>
              <button
                type="button"
                role="tab"
                id={`paket-${i}`}
                aria-selected={i === selected}
                aria-controls="paket-isi"
                onClick={() => setSelected(i)}
                className={`flex min-h-14 items-center gap-4 text-left text-[clamp(2rem,5.6vw,4.75rem)] leading-[1.1] font-extrabold tracking-[-0.03em] transition-colors ${i === selected ? "text-ink" : "text-ink-soft hover:text-ink"}`}
              >
                <span
                  aria-hidden
                  className={`size-[0.3em] shrink-0 rounded-full transition-colors ${i === selected ? "bg-brand outline-ink outline-2 -outline-offset-2" : "bg-transparent"}`}
                />
                {p.name}
              </button>
            </li>
          ))}
        </ul>
        <div
          id="paket-isi"
          role="tabpanel"
          aria-labelledby={`paket-${selected}`}
          key={selected}
          className="lp-swap lg:col-span-5 lg:col-start-8"
        >
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="text-[clamp(2rem,5.6vw,4.75rem)] leading-none font-extrabold tracking-[-0.04em]">
              {plan.figure}
            </span>
            <span className="text-ink-soft text-lg">{plan.period}</span>
          </p>
          <p className="mt-5 max-w-[46ch] text-lg leading-relaxed">
            {plan.body}
          </p>
          <Link
            href="/masuk"
            className="bg-accent text-accent-ink hover:bg-accent/90 mt-7 inline-flex h-12 items-center rounded-full px-6 font-semibold transition-[background-color,transform] active:scale-[0.98]"
          >
            {plan.action}
          </Link>
        </div>
      </div>
    </section>
  );
}
