"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";

const ITEMS = [
  {
    name: "Cookies Cokelat (isi 6)",
    price: 60_000,
    start: 3,
    photo: "/coming-soon/cookies.jpg",
    alt: "Cookies cokelat bertumpuk",
  },
  {
    name: "Kue Mentega (isi 6)",
    price: 55_000,
    start: 0,
    photo: "/coming-soon/kue-mentega.jpg",
    alt: "Kue mentega di atas kertas cup",
  },
] as const;

const rupiah = (n: number) =>
  `Rp ${n.toLocaleString("id-ID").replace(/,/g, ".")}`;

/**
 * Lembar PO yang bisa dicoba langsung: tekan + atau − dan total ikut berubah. Tidak ada pesanan
 * yang dikirim dari sini.
 */
export function PoPreview({ className = "" }: { className?: string }) {
  const [qty, setQty] = useState<number[]>(ITEMS.map((i) => i.start));
  const total = ITEMS.reduce((sum, item, i) => sum + item.price * qty[i], 0);

  return (
    <div
      data-ui
      className={`w-full max-w-[26rem] rounded-2xl bg-white p-5 text-[#1f2030] shadow-[0_30px_70px_-35px_rgb(0_0_0/0.7)] sm:p-6 ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-lg font-bold">PO Kue Kering</p>
          <p className="mt-0.5 text-sm text-[#6a6b7b]">Kirim Senin, 7 Des</p>
        </div>
        <span className="rounded-full bg-[#e4f5b4] px-2.5 py-1 text-xs font-semibold text-[#2f4300]">
          Dibuka
        </span>
      </div>

      <ul className="mt-5 divide-y divide-[#efefea]">
        {ITEMS.map((item, i) => (
          <li
            key={item.name}
            className="cs-rise flex items-center gap-3 py-3"
            style={{ animationDelay: `${280 + i * 100}ms` }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- foto contoh, domain publik/CC0 */}
            <img
              src={item.photo}
              alt={item.alt}
              width={56}
              height={56}
              decoding="async"
              className="size-14 shrink-0 rounded-xl object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{item.name}</p>
              <p className="text-sm text-[#6a6b7b] tabular-nums">
                {rupiah(item.price)}
              </p>
            </div>
            <div className="flex items-center overflow-hidden rounded-full border border-[#e6e6e0]">
              <button
                type="button"
                aria-label={`Kurangi ${item.name}`}
                disabled={qty[i] === 0}
                onClick={() =>
                  setQty((q) =>
                    q.map((v, j) => (j === i ? Math.max(0, v - 1) : v)),
                  )
                }
                className="grid size-10 place-items-center text-[#1f2030] transition-transform active:scale-90 disabled:text-[#c9c9c2]"
              >
                <Minus aria-hidden className="size-4" />
              </button>
              <span className="min-w-7 text-center font-bold tabular-nums">
                {qty[i]}
              </span>
              <button
                type="button"
                aria-label={`Tambah ${item.name}`}
                onClick={() =>
                  setQty((q) => q.map((v, j) => (j === i ? v + 1 : v)))
                }
                className="grid size-10 place-items-center text-[#1f2030] transition-transform active:scale-90"
              >
                <Plus aria-hidden className="size-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-2 flex items-end justify-between border-t border-[#efefea] pt-4">
        <p className="text-sm text-[#6a6b7b]">Total</p>
        <p className="text-2xl font-extrabold tabular-nums" aria-live="polite">
          {rupiah(total)}
        </p>
      </div>
      <p className="mt-4 rounded-xl bg-[#d4ef6a] px-4 py-3 text-center text-sm font-semibold text-[#1f2030]">
        Kirim pesanan ke WhatsApp owner
      </p>
    </div>
  );
}
