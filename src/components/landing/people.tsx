import Image from "next/image";

type Face = { src: string; origin: string; alt: string };

/** Penjual di pasar Indonesia (Wikimedia Commons); setiap lingkaran memperbesar satu wajah. */
const FACES: Face[] = [
  {
    src: "/landing/kue-cempaka.jpg",
    origin: "42% 16%",
    alt: "Penjual kue di pasar sedang menata dagangan",
  },
  {
    src: "/landing/kue-buah.jpg",
    origin: "27% 38%",
    alt: "Penjual kue dan buah di pasar terapung",
  },
  {
    src: "/landing/kue-kertak.jpg",
    origin: "38% 24%",
    alt: "Penjual kue di pasar pagi",
  },
  {
    src: "/landing/kue-buah.jpg",
    origin: "62% 34%",
    alt: "Penjual lain di pasar terapung",
  },
];

/** Deretan wajah penjual yang saling menumpuk, dengan kalimat singkat di sebelahnya. */
export function AvatarStack({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-3 ${className}`}>
      <ul className="flex">
        {FACES.map((face, i) => (
          <li
            key={i}
            className="bg-frame -ml-3 rounded-full p-[3px] first:ml-0"
          >
            <span className="relative block size-12 overflow-hidden rounded-full">
              <Image
                src={face.src}
                alt={face.alt}
                fill
                sizes="48px"
                className="scale-[2.6] object-cover"
                style={{ transformOrigin: face.origin }}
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
