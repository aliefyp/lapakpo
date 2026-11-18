import Image from "next/image";
import { PORTRAITS } from "./people";
import { Reveal } from "./reveal";

const CASES = [
  {
    title: "Makanan dan kue",
    text: "Produksi sekali, kirim serentak, kuota per PO.",
    portrait: PORTRAITS[0],
    product: "/landing/kue-lapis.jpg",
    productFit: "object-[45%_50%]",
    offset: "",
  },
  {
    title: "Baju dan fashion",
    text: "Ukuran dan warna wajib dipilih, kuota per varian.",
    portrait: PORTRAITS[1],
    product: "/landing/kaos.jpg",
    productFit: "object-[30%_50%]",
    offset: "lg:mt-14",
  },
  {
    title: "Jastip",
    text: "Buka titipan sebelum berangkat, tutup di hari yang kamu tentukan.",
    portrait: PORTRAITS[2],
    product: "/landing/toples-tokyo.jpg",
    productFit: "object-[50%_40%]",
    offset: "",
  },
  {
    title: "Kerajinan dan lainnya",
    text: "Dibuat sesuai pesanan, jumlah terbatas, QRIS di halaman pesanan.",
    portrait: PORTRAITS[3],
    product: "/landing/keramik.jpg",
    productFit: "object-center",
    offset: "lg:mt-14",
  },
] as const;

/**
 * Empat jenis penjual sebagai kartu potret tinggi (naik-turun berselang), tiap kartu membawa satu
 * foto produk bundar di sudutnya. Potret hanya ilustrasi jenis penjual, bukan klaim pengguna.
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
          Selama jualanmu dibuka sebentar lalu dikirim serentak, alurnya sama:
          satu link, kuota, dan rekap.
        </p>
      </div>
      <ul className="mt-12 grid grid-cols-2 gap-x-3 gap-y-10 lg:grid-cols-4 lg:gap-x-5">
        {CASES.map((item, i) => (
          <Reveal
            as="li"
            delay={i * 80}
            key={item.title}
            className={`group ${item.offset}`}
          >
            <div className="bg-tile-3 relative aspect-[3/4] overflow-hidden rounded-[2rem]">
              <Image
                src={item.portrait.src}
                alt={item.portrait.alt}
                fill
                sizes="(min-width: 1024px) 24vw, 48vw"
                className={`lp-zoom object-cover transition-transform duration-500 motion-safe:group-hover:scale-105 ${item.portrait.fit}`}
              />
              <span className="bg-frame absolute bottom-3 left-3 block rounded-full p-1 transition-transform duration-300 motion-safe:group-hover:scale-110 motion-safe:group-hover:-rotate-12">
                <span className="relative block size-20 overflow-hidden rounded-full lg:size-28">
                  <Image
                    src={item.product}
                    alt=""
                    fill
                    sizes="112px"
                    className={`object-cover ${item.productFit}`}
                  />
                </span>
              </span>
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
