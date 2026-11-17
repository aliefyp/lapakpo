import Image from "next/image";
import { Blob, Disc, HalfDisc, Ring, Sparkle } from "./shapes";

/**
 * Potret studio (Unsplash, model stok) untuk memberi wajah pada halaman. Bukan pengguna Lapak PO,
 * dan teks di dekatnya tidak mengklaim demikian. Posisi `fit` menjaga wajah tetap di tengah.
 */
export const PORTRAITS = [
  {
    src: "/landing/potret-1.jpg",
    fit: "object-[56%_40%]",
    alt: "Perempuan tersenyum lebar mengenakan kemeja putih di depan dinding warna-warni",
  },
  {
    src: "/landing/potret-2.jpg",
    fit: "object-[53%_40%]",
    alt: "Laki-laki berkacamata tersenyum mengenakan kemeja biru muda",
  },
  {
    src: "/landing/potret-3.jpg",
    fit: "object-[54%_36%]",
    alt: "Perempuan berambut ikal tersenyum mengenakan sweter abu-abu",
  },
  {
    src: "/landing/potret-4.jpg",
    fit: "object-[55%_42%]",
    alt: "Perempuan tersenyum tipis mengenakan sweter hijau muda",
  },
] as const;

/** Deretan wajah yang saling menumpuk, dengan kalimat singkat di sebelahnya. */
export function AvatarStack({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-3 ${className}`}>
      <ul className="flex">
        {PORTRAITS.map((person, i) => (
          <li
            key={person.src}
            className="bg-frame -ml-3 rounded-full p-[3px] first:ml-0"
          >
            <span className="relative block size-12 overflow-hidden rounded-full">
              <Image
                src={person.src}
                alt={i === 0 ? person.alt : ""}
                fill
                sizes="48px"
                className={`scale-[2.2] object-cover ${person.fit}`}
              />
            </span>
          </li>
        ))}
      </ul>
      <p className="text-ink max-w-[16rem] text-left text-sm leading-snug font-semibold">
        Untuk penjual UMKM yang jualan lewat pre-order
      </p>
    </div>
  );
}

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
        zoom="scale-[1.2]"
      />
      <PortraitMask
        person={PORTRAITS[2]}
        className="right-[6%] bottom-[10%] h-[44%] w-[44%] rounded-t-full rounded-b-[2rem]"
        zoom="scale-[1.2]"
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
