import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "./reveal";
import {
  SAMPLE_CHATS,
  SAMPLE_DELIVERIES,
  SAMPLE_ORDERS,
  SAMPLE_RECAP,
} from "./sample-orders";

const PICKUPS = SAMPLE_ORDERS.length - SAMPLE_DELIVERIES.length;
const subheading = "text-2xl font-extrabold tracking-[-0.02em]";
const listHeading = "mt-8 text-base font-bold";

/**
 * Bukti utama halaman: chat yang berantakan di samping rekap dari pesanan yang sama, dengan kartu
 * dan warna yang sama seperti bagian Harga. Lapak PO tidak membaca chat; rekapnya datang dari
 * pesanan lewat link atau yang dicatat owner, dan teksnya mengatakan begitu.
 */
export function Payoff() {
  return (
    <section aria-labelledby="bukti-judul" className="scroll-mt-32">
      <div className="grid gap-4 lg:grid-cols-12 lg:items-end lg:gap-10">
        <h2
          id="bukti-judul"
          className="text-[clamp(1.75rem,3.6vw,3.25rem)] leading-[1.02] font-extrabold tracking-[-0.03em] text-balance lg:col-span-7"
        >
          Dari chat berantakan ke satu rekap
        </h2>
        <p className="text-lg leading-relaxed lg:col-span-5">
          Pesanan yang sama, dua cara mengurusnya. Semua nama dan pesanan di
          sini contoh.
        </p>
      </div>

      <div className="mt-8 grid gap-3 lg:grid-cols-12">
        <Reveal className="bg-ground rounded-[2rem] p-6 lg:col-span-5 lg:p-10">
          <h3 className={subheading}>Kalau lewat chat</h3>
          <p className="text-ink-soft mt-2 text-base leading-relaxed">
            Kamu baca satu per satu, ingat siapa yang ganti, lalu hitung
            sendiri.
          </p>
          <ol className="mt-6 space-y-2">
            {SAMPLE_CHATS.map((chat, i) => (
              <li
                key={`${chat.from}-${chat.text}`}
                className={`bg-field w-fit max-w-[92%] rounded-2xl rounded-bl-sm px-4 py-2.5 ${i % 3 === 1 ? "ml-5" : ""}`}
              >
                <span className="text-ink-soft block text-[0.8125rem] font-semibold">
                  {chat.from}
                </span>
                <span className="block text-base leading-snug">
                  {chat.text}
                </span>
              </li>
            ))}
          </ol>
        </Reveal>

        <Reveal
          delay={100}
          className="bg-sidebar text-sidebar-ink rounded-[2rem] p-6 lg:col-span-7 lg:p-10"
        >
          <h3 className={subheading}>Kalau lewat satu link</h3>
          <p className="text-sidebar-soft mt-2 max-w-[52ch] text-base leading-relaxed">
            Pesanan yang sama diisi pemesan sendiri, jadi jumlahnya terhitung.
            Yang masih datang lewat chat tinggal kamu catat di form.
          </p>

          <h4 className={listHeading}>Rekap produksi</h4>
          <ul className="mt-2">
            {SAMPLE_RECAP.map((row) => (
              <li
                key={row.name}
                className="border-sidebar-edge flex items-baseline justify-between gap-4 border-b py-2.5"
              >
                <span className="text-base font-semibold sm:text-lg">
                  {row.name}
                </span>
                <span className="text-brand shrink-0 text-[clamp(1.75rem,3vw,2.5rem)] leading-none font-extrabold tracking-[-0.03em] tabular-nums">
                  × {row.qty}
                </span>
              </li>
            ))}
          </ul>

          <h4 className={listHeading}>Daftar antar</h4>
          <ul className="mt-2">
            {SAMPLE_DELIVERIES.map((row) => (
              <li
                key={row.name}
                className="border-sidebar-edge flex flex-wrap justify-between gap-x-4 border-b py-2.5 text-base"
              >
                <span className="font-semibold">{row.name}</span>
                <span className="text-sidebar-soft">{row.address}</span>
              </li>
            ))}
          </ul>
          <p className="text-sidebar-soft mt-3 text-base">
            {PICKUPS} pesanan lain ambil sendiri.
          </p>

          <Link
            href="/contoh"
            className="group bg-brand text-brand-ink hover:bg-brand/90 mt-8 inline-flex h-12 items-center gap-2 rounded-full px-6 font-semibold transition-[background-color,transform] active:scale-[0.98]"
          >
            Coba pesan di toko contoh
            <ArrowRight
              aria-hidden
              className="size-4 transition-transform duration-300 motion-safe:group-hover:translate-x-1"
            />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
