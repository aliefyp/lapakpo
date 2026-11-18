import { Bell, Check, QrCode } from "lucide-react";
import { Reveal } from "./reveal";
import { SAMPLE_RECAP } from "./sample-orders";

const miniShape = "w-full max-w-md rounded-2xl p-5 text-ink";
const mini = `bg-ground ${miniShape}`;
const miniField = `bg-field ${miniShape}`;

type Tile = {
  title: string;
  text: string;
  tone: string;
  span: string;
  visual: React.ReactNode;
};

const delay = (n: number) => ({ "--n": n }) as React.CSSProperties;

const TILES: Tile[] = [
  {
    title: "Tak ada lagi jual lebih dari yang sanggup dibuat",
    text: "Kuota tiap produk, bahkan tiap ukuran, berkurang otomatis. Yang habis tidak bisa dipesan lagi.",
    tone: "bg-tile-2",
    span: "lg:col-span-7",
    visual: (
      <div className={mini}>
        <p className="flex items-center justify-between gap-3 text-base font-semibold">
          Dimsum Ori (isi 6)
          <span className="relative text-right tabular-nums">
            <span className="lp-badge-a">Sisa 14</span>
            <span
              aria-hidden
              className="lp-badge-b bg-pill-negative text-pill-negative-ink absolute top-1/2 right-0 -translate-y-1/2 rounded-full px-3 py-1 whitespace-nowrap"
            >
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
    title: "Tahu persis berapa yang harus dibuat",
    text: "Rekap produksi dan daftar antar dihitung dari semua pesanan, tinggal salin.",
    tone: "bg-brand",
    span: "lg:col-span-5",
    visual: (
      <div className={mini}>
        <ul className="space-y-2 text-base font-semibold tabular-nums">
          {SAMPLE_RECAP.slice(0, 3).map(({ name, qty }, i) => (
            <li
              key={name}
              className="lp-line bg-field flex justify-between rounded-xl px-3 py-2"
              style={delay(i)}
            >
              <span>{name}</span>
              <span>× {qty}</span>
            </li>
          ))}
        </ul>
        <p className="lp-pulse bg-sidebar text-sidebar-ink mt-3 rounded-full py-2 text-center text-base font-semibold">
          Salin rekap
        </p>
      </div>
    ),
  },
  {
    title: "Pesanan baru langsung berbunyi di HP",
    text: "Aktifkan notifikasi sekali, lalu HP berbunyi begitu pesanan masuk. Di iPhone, pasang dulu Lapak PO ke layar utama.",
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
    title: "Lihat siapa yang sudah bayar, sekali pandang",
    text: "Status bayar tiap pesanan kelihatan jelas, dan info transfer atau QRIS tampil di halaman pesanan pemesan.",
    tone: "bg-ground",
    span: "lg:col-span-7",
    visual: (
      <div className={miniField}>
        <ul className="space-y-2 text-base">
          {[
            ["Rina", true, 0],
            ["Dewi", false, 1.2],
            ["Sari", false, 3],
          ].map(([name, paid, wait]) => (
            <li
              key={String(name)}
              className="bg-ground flex items-center justify-between gap-3 rounded-xl px-3 py-2"
            >
              <span className="flex items-center gap-2 font-semibold">
                <QrCode aria-hidden className="size-4" />
                {name}
              </span>
              <span className="relative min-h-7 min-w-28 text-right text-sm font-bold">
                {paid ? (
                  <span className="bg-pill-positive text-pill-positive-ink absolute top-0 right-0 rounded-full px-3 py-1 whitespace-nowrap">
                    Lunas
                  </span>
                ) : (
                  <>
                    <span
                      className="lp-flip-a bg-pill-warning text-pill-warning-ink absolute top-0 right-0 rounded-full px-3 py-1 whitespace-nowrap"
                      style={{ animationDelay: `${wait}s` }}
                    >
                      Belum bayar
                    </span>
                    <span
                      aria-hidden
                      className="lp-flip-b bg-pill-positive text-pill-positive-ink absolute top-0 right-0 rounded-full px-3 py-1 whitespace-nowrap"
                      style={{ animationDelay: `${wait}s` }}
                    >
                      Lunas
                    </span>
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      </div>
    ),
  },
  {
    title: "Satu produk, banyak ukuran dan warna",
    text: "Pemesan wajib memilih varian. Harga dan kuota diatur per varian, tanpa banyak link.",
    tone: "bg-tile-3",
    span: "lg:col-span-4",
    visual: (
      <div className={`${mini} flex items-center justify-center gap-2`}>
        {["S", "M", "L", "XL"].map((size, i) => (
          <span
            key={size}
            className={`lp-pick grid size-11 place-items-center rounded-full text-base font-bold ${i === 1 ? "bg-brand" : "bg-field"}`}
            style={delay(i)}
          >
            {size}
          </span>
        ))}
      </div>
    ),
  },
  {
    title: "Pesanan dari chat, tinggal pilih produk",
    text: "Satu form: pilih produk dan jumlahnya, tambah ongkir atau diskon. Nggak perlu nulis format teks khusus.",
    tone: "bg-ground",
    span: "lg:col-span-4",
    visual: (
      <div className={miniField}>
        <p className="text-ink-soft text-sm">Rina · ambil sendiri</p>
        <ul className="mt-2 space-y-2 text-base font-semibold">
          {[
            ["Dimsum Ori", 2],
            ["Kaos Zodiak M", 1],
          ].map(([name, qty]) => (
            <li
              key={String(name)}
              className="bg-ground flex items-center justify-between gap-3 rounded-xl px-3 py-2"
            >
              {name}
              <span className="bg-field flex items-center gap-3 rounded-full px-3 py-1 text-sm tabular-nums">
                <span aria-hidden className="text-ink-soft">
                  −
                </span>
                {qty}
                <span aria-hidden>+</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    ),
  },
  {
    title: "PO berikutnya siap dalam hitungan menit",
    text: "Produk, harga, dan pilihan tambahan sudah tersimpan. PO baru tinggal pilih produk dan atur tanggal kirim.",
    tone: "bg-brand-soft",
    span: "lg:col-span-4",
    visual: (
      <div className={mini}>
        <ul className="space-y-2 text-base font-semibold">
          {["Dimsum Ori (isi 6)", "Kaos Zodiak", "Camilan Tokyo"].map(
            (name, i) => (
              <li
                key={name}
                className="lp-line bg-field flex items-center gap-3 rounded-xl px-3 py-2"
                style={delay(i)}
              >
                <span className="bg-brand grid size-5 shrink-0 place-items-center rounded-full">
                  <Check aria-hidden className="size-3" />
                </span>
                {name}
              </li>
            ),
          )}
        </ul>
      </div>
    ),
  },
];

/** Tujuh nilai jual, tiap kotak dengan potongan kecil yang bergerak sendiri. */
export function Features() {
  return (
    <section id="fitur" aria-labelledby="fitur-judul" className="scroll-mt-32">
      <h2
        id="fitur-judul"
        className="text-[clamp(1.75rem,3.6vw,3.25rem)] leading-[1.02] font-extrabold tracking-[-0.03em] text-balance"
      >
        Yang tak perlu lagi kamu hitung sendiri
      </h2>
      <ul className="mt-8 grid gap-3 lg:grid-cols-12">
        {TILES.map((tile, i) => (
          <Reveal
            as="li"
            delay={(i % 3) * 80}
            key={tile.title}
            className={`${tile.tone} ${tile.span} flex flex-col justify-between gap-8 rounded-[2rem] p-6 transition-transform duration-300 motion-safe:hover:-translate-y-1.5 lg:p-8`}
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
