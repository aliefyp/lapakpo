import Image from "next/image";
import { Reveal } from "./reveal";

const CASES = [
  {
    title: "Makanan dan kue",
    text: "Produksi sekali, kirim serentak, kuota per batch.",
    src: "/landing/kue-lapis.jpg",
    alt: "Tiga potong kue lapis berwarna di atas daun pisang",
    fit: "object-[45%_50%]",
    offset: "",
  },
  {
    title: "Baju dan fashion",
    text: "Ukuran dan warna wajib dipilih, kuota per varian.",
    src: "/landing/kaos.jpg",
    alt: "Rak kaos bergambar terlipat di sebuah toko",
    fit: "object-[30%_50%]",
    offset: "lg:mt-14",
  },
  {
    title: "Jastip",
    text: "Buka titipan sebelum berangkat, tutup di hari yang Anda tentukan.",
    src: "/landing/toples-tokyo.jpg",
    alt: "Rak toples berisi camilan di sebuah toko di Tokyo",
    fit: "object-[50%_40%]",
    offset: "",
  },
  {
    title: "Kerajinan dan lainnya",
    text: "Dibuat sesuai pesanan, jumlah terbatas, QRIS di halaman pesanan.",
    src: "/landing/keramik.jpg",
    alt: "Tumpukan gerabah tanah liat buatan tangan",
    fit: "object-[60%_50%]",
    offset: "lg:mt-14",
  },
] as const;

/**
 * Empat jenis jualan sebagai foto tegak dengan keterangan singkat, naik-turun berselang. Foto
 * mengecil pelan saat masuk layar. Sengaja tanpa daftar fitur supaya tidak sesak.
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
      <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-8 lg:grid-cols-4 lg:gap-x-5">
        {CASES.map((item, i) => (
          <Reveal
            as="li"
            delay={i * 80}
            key={item.title}
            className={item.offset}
          >
            <div className="relative aspect-[3/4] overflow-hidden rounded-[2rem]">
              <Image
                src={item.src}
                alt={item.alt}
                fill
                sizes="(min-width: 1024px) 24vw, 48vw"
                className={`lp-zoom object-cover ${item.fit}`}
              />
            </div>
            <h3 className="mt-4 text-xl leading-snug font-extrabold tracking-[-0.01em]">
              {item.title}
            </h3>
            <p className="mt-1 max-w-[30ch] text-base leading-snug">
              {item.text}
            </p>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
