import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { archivoLazyVariable } from "@/app/fonts-lazy";
import {
  SAMPLE_CHATS,
  SAMPLE_DELIVERIES,
  SAMPLE_ORDERS,
  SAMPLE_RECAP,
} from "./sample-orders";

const PICKUPS = SAMPLE_ORDERS.length - SAMPLE_DELIVERIES.length;

/**
 * Bukti utama halaman: chat yang berantakan di samping rekap dari pesanan yang sama, memakai bahasa
 * "spanduk PO" halaman toko (tema Klasik). Lapak PO tidak membaca chat; rekapnya datang dari
 * pesanan lewat link atau yang dicatat owner, dan teksnya mengatakan begitu.
 */
export function Payoff() {
  return (
    <section
      aria-labelledby="bukti-judul"
      data-theme="krem-klasik"
      className={`${archivoLazyVariable} bg-ground text-ink mx-[calc(50%-50vw)]`}
    >
      <div className="t-banner">
        <div className="mx-auto max-w-[84rem] px-4 py-8 lg:px-6 lg:py-12">
          <h2
            id="bukti-judul"
            className="t-display max-w-[14ch] text-[clamp(3.25rem,10vw,9rem)] lg:max-w-[20ch]"
          >
            Dari chat berantakan ke satu rekap
          </h2>
          <dl className="mt-6 grid max-w-md grid-cols-[auto_1fr] gap-x-4 gap-y-0.5 text-lg leading-snug">
            <dt className="opacity-80">PO</dt>
            <dd className="font-semibold">Akhir Pekan</dd>
            <dt className="opacity-80">Kirim</dt>
            <dd className="font-semibold">Sabtu</dd>
            <dt className="opacity-80">Tutup</dt>
            <dd className="font-semibold">Kamis, 20.00 WIB</dd>
          </dl>
          <p className="mt-4 text-base">
            Semua nama dan pesanan di sini contoh.
          </p>
        </div>
      </div>

      <div className="mx-auto grid max-w-[84rem] gap-12 px-4 py-12 lg:grid-cols-12 lg:gap-16 lg:px-6 lg:py-20">
        <div className="lg:col-span-5">
          <h3 className="t-heading text-[clamp(2rem,4vw,3.25rem)]">
            Kalau lewat chat
          </h3>
          <p className="text-ink-soft mt-3 max-w-[38ch] text-lg leading-snug">
            Kamu baca satu per satu, ingat siapa yang ganti, lalu hitung
            sendiri.
          </p>
          <ol className="mt-6 space-y-2">
            {SAMPLE_CHATS.map((chat, i) => (
              <li
                key={`${chat.from}-${chat.text}`}
                className={`bg-field w-fit max-w-[92%] rounded-2xl rounded-tl-sm px-4 py-2 ${i % 3 === 1 ? "ml-6" : ""}`}
              >
                <span className="text-ink-soft block text-sm font-semibold">
                  {chat.from}
                </span>
                <span className="block text-base leading-snug">
                  {chat.text}
                </span>
              </li>
            ))}
          </ol>
        </div>

        <div className="lg:col-span-7">
          <h3 className="t-heading text-[clamp(2rem,4vw,3.25rem)]">
            Kalau lewat satu link
          </h3>
          <p className="text-ink-soft mt-3 max-w-[46ch] text-lg leading-snug">
            Pesanan yang sama diisi pemesan sendiri, jadi jumlahnya terhitung.
            Yang masih datang lewat chat tinggal kamu catat di form.
          </p>

          <h4 className="t-title mt-8 text-xl">Rekap produksi</h4>
          <ul className="border-ink mt-2 border-t-2">
            {SAMPLE_RECAP.map((row, i) => (
              <li
                key={row.name}
                className="border-line flex items-baseline justify-between gap-4 border-b py-3"
              >
                <span className="t-title text-lg sm:text-2xl">{row.name}</span>
                <span
                  className="lp-stamp t-price text-accent shrink-0 text-[clamp(2.25rem,6vw,4rem)]"
                  style={{ "--n": i } as React.CSSProperties}
                >
                  × {row.qty}
                </span>
              </li>
            ))}
          </ul>

          <h4 className="t-title mt-8 text-xl">Daftar antar</h4>
          <ul className="border-ink mt-2 border-t-2">
            {SAMPLE_DELIVERIES.map((row) => (
              <li
                key={row.name}
                className="border-line flex flex-wrap justify-between gap-x-4 border-b py-2.5 text-base"
              >
                <span className="font-semibold">{row.name}</span>
                <span>{row.address}</span>
              </li>
            ))}
          </ul>
          <p className="text-ink-soft mt-3 text-base">
            {PICKUPS} pesanan lain ambil sendiri.
          </p>

          <Link
            href="/contoh"
            className="t-btn mt-8 inline-flex min-h-12 items-center gap-2 px-5 py-2 text-lg"
          >
            Coba pesan di toko contoh
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
