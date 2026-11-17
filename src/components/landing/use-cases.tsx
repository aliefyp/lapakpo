import Image from "next/image";
import { Reveal } from "./reveal";

const CASES = [
  {
    title: "Makanan dan kue",
    text: "Produksi sekali, kirim serentak. Atur kuota tiap batch, lalu pakai rekap produksi untuk dapur.",
    chips: ["Tanggal kirim serentak", "Kuota per batch", "Rekap produksi"],
    src: "/landing/kue-lapis.jpg",
    alt: "Tiga potong kue lapis berwarna di atas daun pisang",
    fit: "object-center",
    tone: "bg-tile-1",
  },
  {
    title: "Baju dan fashion",
    text: "Pembeli wajib memilih ukuran atau warna, dan kuota dihitung per varian. PO ditutup saat produksi penuh.",
    chips: ["Varian ukuran dan warna", "Kuota per varian", "Batas tutup"],
    src: "/landing/kaos.jpg",
    alt: "Rak kaos bergambar terlipat di sebuah toko",
    fit: "object-[30%_50%]",
    tone: "bg-tile-3",
  },
  {
    title: "Jastip",
    text: "Buka titipan sebelum berangkat, tutup di hari yang Anda tentukan, dan catat ongkir tiap pesanan.",
    chips: ["Batas tutup", "Ongkir per pesanan", "Pesanan dari chat"],
    src: "/landing/toples-tokyo.jpg",
    alt: "Rak toples berisi camilan di sebuah toko di Tokyo",
    fit: "object-[50%_40%]",
    tone: "bg-brand-soft",
  },
  {
    title: "Kerajinan dan lainnya",
    text: "Dibuat sesuai pesanan dan jumlahnya terbatas. Info bayar dan QRIS tampil di halaman pesanan.",
    chips: ["Kuota terbatas", "QRIS", "Status bayar"],
    src: "/landing/keramik.jpg",
    alt: "Tumpukan gerabah tanah liat buatan tangan",
    fit: "object-center",
    tone: "bg-tile-2",
  },
] as const;

/**
 * Empat jenis jualan, tiap baris berganti sisi foto dan fotonya mengecil pelan saat masuk layar.
 * Tiap baris menyebut fitur yang dipakai jenis jualan itu, jadi jelas bahwa Lapak PO bukan
 * hanya untuk makanan.
 */
export function UseCases() {
  return (
    <section
      id="cocok-untuk"
      aria-labelledby="cocok-untuk-judul"
      className="scroll-mt-20"
    >
      <div className="grid gap-4 lg:grid-cols-12 lg:gap-10">
        <h2
          id="cocok-untuk-judul"
          className="text-[clamp(1.75rem,3.6vw,3.25rem)] leading-[1.02] font-extrabold tracking-[-0.03em] text-balance lg:col-span-7"
        >
          Apa pun yang dijual lewat PO
        </h2>
        <p className="text-lg leading-relaxed lg:col-span-5">
          Selama jualan Anda dibuka sebentar lalu dikirim serentak, alurnya
          sama: satu link, kuota, dan rekap.
        </p>
      </div>
      <ul className="mt-8 space-y-4">
        {CASES.map((item, i) => (
          <Reveal as="li" key={item.title}>
            <article
              className={`${item.tone} grid overflow-hidden rounded-[2rem] lg:min-h-[26rem] lg:grid-cols-2`}
            >
              <div
                className={`flex flex-col justify-between gap-8 p-6 lg:p-10 ${i % 2 ? "lg:order-2" : ""}`}
              >
                <div>
                  <h3 className="text-[clamp(1.5rem,2.6vw,2.25rem)] leading-tight font-extrabold tracking-[-0.02em]">
                    {item.title}
                  </h3>
                  <p className="mt-3 max-w-[40ch] text-lg leading-relaxed">
                    {item.text}
                  </p>
                </div>
                <ul className="flex flex-wrap gap-2">
                  {item.chips.map((chip) => (
                    <li
                      key={chip}
                      className="bg-ground rounded-full px-4 py-2 text-sm font-semibold"
                    >
                      {chip}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="relative min-h-64 overflow-hidden lg:min-h-0">
                <Image
                  src={item.src}
                  alt={item.alt}
                  fill
                  sizes="(min-width: 1024px) 45vw, 100vw"
                  className={`lp-zoom object-cover ${item.fit}`}
                />
              </div>
            </article>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
