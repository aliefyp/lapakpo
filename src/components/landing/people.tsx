import Image from "next/image";
import { Blob, Disc, HalfDisc, Ring, Sparkle } from "./shapes";

/**
 * Potret buatan AI (tokoh fiktif) untuk memberi wajah pada halaman. Bukan pengguna Lapak PO, dan
 * teks di dekatnya tidak mengklaim demikian. Posisi `fit` menjaga wajah tetap di tengah.
 */
export const PORTRAITS = [
  {
    src: "/landing/potret-ai-1.jpg",
    fit: "object-[50%_30%]",
    alt: "Perempuan berhijab hijau mint dan celemek tersenyum sambil memegang nampan kue lapis",
  },
  {
    src: "/landing/potret-ai-2.jpg",
    fit: "object-[50%_25%]",
    alt: "Laki-laki berkacamata tersenyum memegang tumpukan kaus terlipat dan gantungan baju",
  },
  {
    src: "/landing/potret-ai-3.jpg",
    fit: "object-[50%_32%]",
    alt: "Perempuan berambut panjang tersenyum riang memegang paper bag belanja dan kardus paket",
  },
  {
    src: "/landing/potret-ai-4.jpg",
    fit: "object-[50%_30%]",
    alt: "Ibu berblus batik tersenyum tipis memegang gerabah tanah liat",
  },
] as const;

/**
 * Kolase potret di blok CTA: potret dalam bentuk pil, lingkaran, dan lengkung, dikelilingi bentuk
 * geometris datar berwarna palet platform.
 */
export function PeopleCollage({ className = "" }: { className?: string }) {
  return (
    <div
      className={`relative mx-auto aspect-[5/6] w-full max-w-md ${className}`}
    >
      <HalfDisc className="text-sidebar absolute bottom-0 left-[2%] w-[34%]" />
      <Blob className="text-tile-1 absolute top-[2%] left-[40%] w-[20%]" />
      <Ring className="text-tile-3 absolute bottom-[34%] left-[42%] w-[18%]" />
      <Sparkle className="text-ground absolute top-[48%] left-[2%] w-[9%]" />
      <Disc className="text-ground absolute right-[3%] bottom-[2%] w-[9%]" />

      <PortraitMask
        person={PORTRAITS[0]}
        className="top-[12%] left-0 h-[66%] w-[44%] rounded-full"
      />
      <PortraitMask
        person={PORTRAITS[1]}
        className="top-0 right-0 aspect-square w-[44%] rounded-full"
        zoom="scale-100"
      />
      <PortraitMask
        person={PORTRAITS[2]}
        className="right-[6%] bottom-[10%] h-[44%] w-[44%] rounded-t-full rounded-b-[2rem]"
        zoom="scale-100"
      />
    </div>
  );
}

function PortraitMask({
  person,
  className,
  zoom = "scale-100",
}: {
  person: (typeof PORTRAITS)[number];
  className: string;
  zoom?: string;
}) {
  return (
    <span className={`bg-tile-3 absolute block overflow-hidden ${className}`}>
      <Image
        src={person.src}
        alt={person.alt}
        fill
        sizes="(min-width: 1024px) 20vw, 40vw"
        className={`${zoom} object-cover ${person.fit}`}
      />
    </span>
  );
}
