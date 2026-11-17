import Image from "next/image";
import { Reveal } from "./reveal";
import { Scallop } from "./scallop";

type Photo = {
  src: string;
  label: string;
  alt: string;
  fit: string;
  area: string;
};

const PHOTOS: Photo[] = [
  {
    src: "/landing/dimsum.jpg",
    label: "Dimsum dan frozen food",
    alt: "Dimsum dalam keranjang bambu dengan saus sambal",
    fit: "object-[50%_70%]",
    area: "lg:col-span-4 lg:row-span-2 aspect-[4/5] md:aspect-[4/3] lg:aspect-auto",
  },
  {
    src: "/landing/kue-lapis.jpg",
    label: "Kue basah dan jajan pasar",
    alt: "Tiga potong kue lapis berwarna di atas daun pisang",
    fit: "object-center",
    area: "lg:col-span-8 aspect-[16/10] lg:aspect-auto lg:min-h-[22rem]",
  },
  {
    src: "/landing/risol.jpg",
    label: "Risoles dan makanan beku",
    alt: "Risoles terbungkus plastik dalam wadah",
    fit: "object-center",
    area: "lg:col-span-4 aspect-[4/3] lg:aspect-auto lg:min-h-[16rem]",
  },
  {
    src: "/landing/nastar.jpg",
    label: "Kue kering lebaran",
    alt: "Tiga kue nastar kuning dengan isian nanas",
    fit: "object-center",
    area: "lg:col-span-4 aspect-[4/3] lg:aspect-auto lg:min-h-[16rem]",
  },
];

/** Untuk siapa Lapak PO: foto makanan rumahan, tiap foto bertepi gelombang seperti kanopi. */
export function Audience() {
  return (
    <section aria-labelledby="untuk-siapa">
      <Reveal className="grid gap-x-10 gap-y-4 lg:grid-cols-12">
        <h2
          id="untuk-siapa"
          className="text-[clamp(1.75rem,3.6vw,3.25rem)] leading-[1.02] font-extrabold tracking-[-0.03em] lg:col-span-6"
        >
          Untuk dapur yang jualan lewat PO
        </h2>
        <p className="text-lg leading-relaxed lg:col-span-5 lg:col-start-8">
          Kue, dimsum, katering rumahan, frozen food: produksi sekali, kirim
          serentak di tanggal yang sama. Semua diatur dari HP, di sela kerja
          dapur.
        </p>
      </Reveal>
      <ul className="mt-8 grid gap-3 md:grid-cols-2 lg:grid-cols-12">
        {PHOTOS.map((photo, i) => (
          <Reveal
            as="li"
            delay={i * 80}
            key={photo.src}
            className={`relative overflow-hidden rounded-[2rem] ${photo.area}`}
          >
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className={`object-cover ${photo.fit}`}
            />
            <p className="bg-ground absolute bottom-7 left-4 rounded-full px-4 py-2 text-sm font-semibold">
              {photo.label}
            </p>
            <Scallop
              direction="up"
              radius={14}
              className="text-frame absolute right-0 bottom-0 left-0"
            />
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
