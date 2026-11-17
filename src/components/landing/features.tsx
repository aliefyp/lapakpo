import { Bell, Lock, QrCode } from "lucide-react";
import { Reveal } from "./reveal";

const mini = "bg-ground w-full max-w-md rounded-2xl p-5 text-ink";

type Tile = {
  title: string;
  text: string;
  tone: string;
  span: string;
  visual: React.ReactNode;
};

const TILES: Tile[] = [
  {
    title: "Kuota habis, tombol pesan ikut mati",
    text: "Pemesan tidak bisa memesan melebihi sisa. Anda tetap bisa mencatat pesanan manual.",
    tone: "bg-tile-2",
    span: "lg:col-span-7",
    visual: (
      <div className={mini}>
        <p className="flex items-center justify-between gap-3 text-base font-semibold">
          Dimsum Ori (isi 6)
          <span className="relative text-right tabular-nums">
            <span className="lp-badge-a">Sisa 14</span>
            <span className="lp-badge-b bg-pill-negative text-pill-negative-ink absolute top-1/2 right-0 -translate-y-1/2 rounded-full px-3 py-1 whitespace-nowrap">
              Habis
            </span>
          </span>
        </p>
        <div className="bg-field mt-3 h-3 overflow-hidden rounded-full">
          <div className="lp-drain bg-brand h-full w-[30%] rounded-full" />
        </div>
      </div>
    ),
  },
  {
    title: "PO tutup sendiri",
    text: "Tepat di batas tutup yang Anda tentukan, tanpa perlu dijaga.",
    tone: "bg-ground",
    span: "lg:col-span-5",
    visual: (
      <div className={`${mini} bg-field flex items-center gap-3`}>
        <Lock aria-hidden className="size-5 shrink-0" />
        <p className="relative min-h-6 flex-1 text-base font-semibold">
          <span className="lp-flip-a">Tutup dalam 2 jam</span>
          <span className="lp-flip-b absolute inset-0">PO sudah ditutup</span>
        </p>
      </div>
    ),
  },
  {
    title: "Pesanan baru langsung berbunyi",
    text: "Notifikasi di HP, dan daftar pesanan terbarui tanpa muat ulang.",
    tone: "bg-sidebar text-sidebar-ink",
    span: "lg:col-span-5",
    visual: (
      <div
        className={`${mini} lp-toast flex items-center gap-3`}
        role="img"
        aria-label="Notifikasi: pesanan baru dari Contoh Rina, Rp 135.000"
      >
        <span className="bg-brand text-brand-ink grid size-9 shrink-0 place-items-center rounded-full">
          <Bell aria-hidden className="size-4" />
        </span>
        <p className="text-base">
          <span className="font-bold">Pesanan baru</span>
          <span className="text-ink-soft block">Contoh Rina · Rp 135.000</span>
        </p>
      </div>
    ),
  },
  {
    title: "Rekap dan daftar antar siap salin",
    text: "Total tiap produk dihitung dari pesanan yang masuk, tinggal tempel ke WhatsApp.",
    tone: "bg-brand",
    span: "lg:col-span-7",
    visual: (
      <div className={mini}>
        <ul className="space-y-2 text-base font-semibold tabular-nums">
          {[
            ["Dimsum Ori (isi 6)", "× 12"],
            ["Kaos Zodiak M", "× 5"],
            ["Camilan Tokyo 200 g", "× 3"],
          ].map(([name, qty], i) => (
            <li
              key={name}
              className="lp-line bg-field flex justify-between rounded-xl px-3 py-2"
              style={{ "--n": i } as React.CSSProperties}
            >
              <span>{name}</span>
              <span>{qty}</span>
            </li>
          ))}
        </ul>
        <p className="lp-pulse bg-sidebar text-sidebar-ink mt-3 rounded-full py-2 text-center text-base font-semibold">
          Salin ke WhatsApp
        </p>
      </div>
    ),
  },
  {
    title: "Ukuran, warna, atau rasa",
    text: "Satu pilihan wajib per produk, dengan harga dan kuota per varian.",
    tone: "bg-tile-3",
    span: "lg:col-span-4",
    visual: (
      <div className={`${mini} flex items-center justify-center gap-2`}>
        {["S", "M", "L", "XL"].map((size, i) => (
          <span
            key={size}
            className={`lp-pick grid size-11 place-items-center rounded-full text-base font-bold ${i === 1 ? "bg-brand" : "bg-field"}`}
            style={{ "--n": i } as React.CSSProperties}
          >
            {size}
          </span>
        ))}
      </div>
    ),
  },
  {
    title: "Info bayar dan status lunas",
    text: "Transfer atau QRIS tampil di halaman pesanan. Anda yang menandai lunas.",
    tone: "bg-tile-1",
    span: "lg:col-span-4",
    visual: (
      <div className={`${mini} flex items-center justify-between gap-3`}>
        <QrCode aria-hidden className="size-9 shrink-0" />
        <p className="relative min-h-7 min-w-28 text-right text-base font-bold">
          <span className="lp-flip-a bg-pill-warning text-pill-warning-ink absolute top-0 right-0 rounded-full px-3 py-1 whitespace-nowrap">
            Belum bayar
          </span>
          <span className="lp-flip-b bg-pill-positive text-pill-positive-ink absolute top-0 right-0 rounded-full px-3 py-1 whitespace-nowrap">
            Lunas
          </span>
        </p>
      </div>
    ),
  },
  {
    title: "Pesanan dari chat tinggal dicatat",
    text: "Satu form lengkap dengan add-on, ongkir, dan diskon.",
    tone: "bg-brand-soft",
    span: "lg:col-span-4",
    visual: (
      <div className={mini}>
        <p className="text-ink-soft text-sm">Nama dan pesanan</p>
        <p className="bg-field mt-1 flex items-center overflow-hidden rounded-xl px-3 py-2 text-base font-semibold">
          <span className="lp-type whitespace-nowrap">
            Rina · 2 Dimsum, 1 Kaos M
          </span>
          <span
            aria-hidden
            className="lp-caret bg-ink ml-0.5 inline-block h-4 w-0.5"
          />
        </p>
      </div>
    ),
  },
];

/** Tujuh hal yang beres otomatis, tiap kotak dengan potongan kecil yang bergerak sendiri. */
export function Features() {
  return (
    <section id="fitur" aria-labelledby="fitur-judul" className="scroll-mt-20">
      <h2
        id="fitur-judul"
        className="max-w-[18ch] text-[clamp(1.75rem,3.6vw,3.25rem)] leading-[1.02] font-extrabold tracking-[-0.03em] text-balance"
      >
        Yang beres tanpa Anda jaga
      </h2>
      <ul className="mt-8 grid gap-3 lg:grid-cols-12">
        {TILES.map((tile, i) => (
          <Reveal
            as="li"
            delay={(i % 3) * 80}
            key={tile.title}
            className={`${tile.tone} ${tile.span} flex flex-col justify-between gap-8 rounded-[2rem] p-6 lg:p-8`}
          >
            <div className="flex min-h-36 items-center justify-center">
              {tile.visual}
            </div>
            <div>
              <h3 className="text-xl leading-snug font-extrabold tracking-[-0.01em]">
                {tile.title}
              </h3>
              <p className="mt-2 max-w-[44ch] text-base leading-relaxed">
                {tile.text}
              </p>
            </div>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
