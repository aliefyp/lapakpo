import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LapakPoMark, LapakPoWordmark } from "@/components/brand-mark";
import { Scallop } from "./scallop";

export const NAV = [
  ["Cara kerja", "#cara-kerja"],
  ["Fitur", "#fitur"],
  ["Harga", "#harga"],
  ["Tanya jawab", "#tanya-jawab"],
] as const;

type Chip = {
  src: string;
  label: string;
  note: string;
  position: string;
  fit: string;
  delay: string;
};

/** Menu contoh di sekeliling judul; hanya nama dan ukuran, tanpa angka penjualan. */
const CHIPS: Chip[] = [
  {
    src: "/landing/dimsum.jpg",
    label: "Dimsum Ori",
    note: "isi 6",
    position: "left-[4%] top-[30%]",
    fit: "object-[85%_88%]",
    delay: "0s",
  },
  {
    src: "/landing/kue-lapis.jpg",
    label: "Kue Lapis",
    note: "satu loyang",
    position: "left-[13%] top-[62%]",
    fit: "object-[60%_50%]",
    delay: "-1.8s",
  },
  {
    src: "/landing/nastar.jpg",
    label: "Nastar",
    note: "toples",
    position: "right-[5%] top-[26%]",
    fit: "object-center",
    delay: "-3.2s",
  },
  {
    src: "/landing/risol.jpg",
    label: "Risoles Mayo",
    note: "isi 10",
    position: "right-[11%] top-[60%]",
    fit: "object-center",
    delay: "-4.4s",
  },
];

function ChipPhoto({
  chip,
  size,
  pill = true,
}: {
  chip: Chip;
  size: string;
  pill?: boolean;
}) {
  return (
    <span className="flex items-center gap-2">
      <span
        className={`bg-ground relative block shrink-0 overflow-hidden rounded-full p-1 ${size}`}
      >
        <span className="relative block size-full overflow-hidden rounded-full">
          <Image
            src={chip.src}
            alt=""
            fill
            sizes="96px"
            className={`object-cover ${chip.fit}`}
          />
        </span>
      </span>
      <span
        className={`text-sm leading-tight font-semibold ${pill ? "bg-sidebar text-sidebar-ink rounded-full px-3 py-1.5" : "text-ink"}`}
      >
        {chip.label}
        <span
          className={`block text-[0.8125rem] font-medium ${pill ? "text-sidebar-soft" : "text-ink-soft"}`}
        >
          {chip.note}
        </span>
      </span>
    </span>
  );
}

export function Hero() {
  return (
    <header className="text-brand-ink relative pb-[18px]">
      <div className="bg-brand-soft relative overflow-hidden rounded-t-[2rem] px-4 pt-4 pb-12 lg:px-8 lg:pb-20">
        <nav
          aria-label="Utama"
          className="bg-ground relative z-10 mx-auto flex max-w-5xl items-center justify-between gap-3 rounded-full py-2 pr-2 pl-5"
        >
          <Link href="/" className="text-ink flex items-center gap-1.5">
            <LapakPoMark className="text-ink size-6" />
            <LapakPoWordmark className="h-[1.125rem]" />
          </Link>
          <ul className="text-ink hidden items-center gap-1 text-sm font-semibold md:flex">
            {NAV.map(([label, href]) => (
              <li key={href}>
                <a
                  href={href}
                  className="hover:bg-ink/5 rounded-full px-3 py-2 transition-colors"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <span className="flex items-center gap-1">
            <Link
              href="/masuk"
              className="text-ink hover:bg-ink/5 rounded-full px-3 py-2.5 text-sm font-semibold transition-colors"
            >
              Masuk
            </Link>
            <Link
              href="/masuk"
              className="bg-accent text-accent-ink hover:bg-accent/90 hidden rounded-full px-4 py-2.5 text-sm font-semibold transition-colors active:scale-[0.98] sm:inline-flex"
            >
              Daftar gratis
            </Link>
          </span>
        </nav>

        <div className="relative z-10 mx-auto mt-14 max-w-3xl text-center lg:mt-20">
          <h1 className="text-ink text-[clamp(2rem,5.6vw,4.75rem)] leading-[1] font-extrabold tracking-[-0.035em] text-balance">
            Pre-order rapi, tanpa rekap chat.
          </h1>
          <p className="text-ink mx-auto mt-5 max-w-[34rem] text-lg leading-relaxed">
            Satu link toko untuk semua PO. Pemesan memilih menu, pesanannya
            masuk ke WhatsApp Anda, dan rekapnya kami hitungkan.
          </p>
          <div className="mt-8 flex flex-col items-center gap-3">
            <Link
              href="/masuk"
              className="bg-accent text-accent-ink hover:bg-accent/90 inline-flex h-14 items-center gap-3 rounded-full pr-2 pl-7 text-base font-semibold transition-[background-color,transform] active:scale-[0.98]"
            >
              Daftar gratis dengan Google
              <span className="bg-brand text-brand-ink grid size-10 place-items-center rounded-full">
                <ArrowRight aria-hidden className="size-5" />
              </span>
            </Link>
            <p className="text-ink-soft text-sm">
              Gratis selama masa awal. Pemesan tidak perlu akun.
            </p>
          </div>
        </div>

        {/* Layar lebar: menu contoh mengambang di kiri dan kanan judul. */}
        <ul aria-label="Contoh menu di toko" className="hidden lg:block">
          {CHIPS.map((chip) => (
            <li
              key={chip.label}
              className={`lp-float absolute ${chip.position}`}
              style={{ animationDelay: chip.delay }}
            >
              <ChipPhoto chip={chip} size="size-[5.5rem]" />
            </li>
          ))}
        </ul>
        {/* Layar kecil: deretan yang sama di bawah ajakan. */}
        <ul
          aria-label="Contoh menu di toko"
          className="relative z-10 mx-auto mt-10 grid max-w-md grid-cols-2 gap-x-3 gap-y-4 lg:hidden"
        >
          {CHIPS.map((chip) => (
            <li key={chip.label}>
              <ChipPhoto chip={chip} size="size-16" pill={false} />
            </li>
          ))}
        </ul>
      </div>
      <Scallop
        radius={18}
        className="text-brand-soft absolute right-0 bottom-0 left-0"
      />
    </header>
  );
}
