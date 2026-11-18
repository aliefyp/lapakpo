import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { Ring, Sparkle } from "./shapes";
import { SignupLink } from "./signup-link";

type Chip = {
  src: string;
  label: string;
  note: string;
  position: string;
  fit: string;
  shift: string;
  delay: string;
};

/** Empat jenis jualan di sekeliling judul: makanan, baju, jastip, kerajinan. Hanya nama dan jenis. */
const CHIPS: Chip[] = [
  {
    src: "/landing/dimsum.jpg",
    label: "Dimsum",
    note: "makanan",
    position: "left-[3%] top-[30%]",
    fit: "object-[85%_88%]",
    shift: "-70px",
    delay: "0s",
  },
  {
    src: "/landing/kaos.jpg",
    label: "Kaos",
    note: "baju, ukuran S\u2060–\u2060XL",
    position: "left-[9%] top-[66%]",
    fit: "object-[30%_50%]",
    shift: "-30px",
    delay: "-1.8s",
  },
  {
    src: "/landing/toples-tokyo.jpg",
    label: "Camilan Tokyo",
    note: "jastip",
    position: "right-[3%] top-[28%]",
    fit: "object-[50%_40%]",
    shift: "-60px",
    delay: "-3.2s",
  },
  {
    src: "/landing/keramik.jpg",
    label: "Gerabah",
    note: "kerajinan",
    position: "right-[8%] top-[64%]",
    fit: "object-center",
    shift: "-26px",
    delay: "-4.4s",
  },
];

/** Dua kelompok kata: yang kedua diberi blok lime sebagai aksen. */
const HEADING = [
  ["Pre-order", "rapi,"],
  ["tanpa", "rekap", "chat."],
] as const;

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
            loading="eager"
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

/** Pembuka halaman di atas kanvas polos: judul beraksen, paragraf besar, ajakan, dan wajah penjual. */
export function Hero() {
  let n = 0;
  return (
    <header className="relative flex min-h-[calc(100svh-4rem)] flex-col justify-center pb-16">
      <div className="relative z-10 mx-auto max-w-4xl pt-8 text-center">
        <h1 className="text-[clamp(2rem,5.6vw,4.75rem)] leading-[1.08] font-extrabold tracking-[-0.035em] text-balance">
          {HEADING.map((group, g) => {
            const words = group.map((word, i) => (
              <span key={word}>
                <span
                  className="lp-word"
                  style={{ "--n": n++ } as React.CSSProperties}
                >
                  {word}
                </span>
                {i < group.length - 1 ? " " : ""}
              </span>
            ));
            return g === 1 ? (
              <span
                key={g}
                className="bg-brand text-brand-ink rounded-[0.22em] box-decoration-clone px-[0.2em] py-[0.02em]"
              >
                {words}
              </span>
            ) : (
              <span key={g}>{words} </span>
            );
          })}
        </h1>
        <p className="mx-auto mt-7 max-w-[40rem] text-[clamp(1.25rem,2vw,1.625rem)] leading-snug">
          Satu link toko untuk PO{" "}
          <strong className="decoration-brand font-bold underline decoration-[0.38em] underline-offset-[-0.12em] [text-decoration-skip-ink:none]">
            makanan, baju, jastip
          </strong>
          , atau apa pun yang kamu jual. Pesanan{" "}
          <strong className="decoration-brand font-bold underline decoration-[0.38em] underline-offset-[-0.12em] [text-decoration-skip-ink:none]">
            tercatat rapi
          </strong>
          , rekapnya jadi otomatis.
        </p>
        <div className="mt-9 flex flex-col items-center gap-3">
          <SignupLink
            from="hero"
            className="group bg-accent text-accent-ink hover:bg-accent/90 inline-flex h-14 items-center gap-3 rounded-full pr-2 pl-7 text-base font-semibold transition-[background-color,transform] active:scale-[0.98]"
          >
            Daftar gratis dengan Google
            <span className="bg-brand text-brand-ink grid size-10 place-items-center rounded-full transition-transform duration-300 motion-safe:group-hover:translate-x-1 motion-safe:group-hover:rotate-[-45deg]">
              <ArrowRight aria-hidden className="size-5" />
            </span>
          </SignupLink>
          <Link
            href="/contoh"
            className="decoration-ink inline-flex min-h-11 items-center text-base font-semibold underline decoration-2 underline-offset-4"
          >
            Lihat contoh toko
          </Link>
          <p className="text-ink-soft max-w-[40ch] text-sm text-balance">
            Gratis selama masa awal, dan kamu dikabari dulu sebelum ada paket
            berbayar. Pemesan tanpa akun.
          </p>
        </div>
      </div>

      {/* Bentuk geometris ceria di pinggir, bergeser pelan saat digulir. */}
      <div aria-hidden className="hidden lg:block">
        {[
          ["right-[2%] top-[80%] w-14", Ring, "text-tile-3", "-55px"],
          ["left-[24%] top-[2%] w-9", Sparkle, "text-brand", "-30px"],
        ].map(([pos, Shape, color, shift], i) => {
          const Component = Shape as typeof Ring;
          return (
            <div
              key={i}
              className={`lp-par absolute ${pos as string}`}
              style={{ "--lp-shift": shift } as React.CSSProperties}
            >
              <Component className={`${color as string} w-full`} />
            </div>
          );
        })}
      </div>

      {/* Layar lebar: jenis jualan mengambang di kiri dan kanan, bergeser berbeda saat digulir. */}
      <ul aria-label="Jenis jualan" className="hidden lg:block">
        {CHIPS.map((chip) => (
          <li key={chip.label} className={`absolute ${chip.position}`}>
            <div
              className="lp-par"
              style={{ "--lp-shift": chip.shift } as React.CSSProperties}
            >
              <div className="lp-float" style={{ animationDelay: chip.delay }}>
                <div className="cursor-default transition-transform duration-300 motion-safe:hover:scale-110 motion-safe:hover:-rotate-3">
                  <ChipPhoto chip={chip} size="size-[5.5rem]" />
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <ul
        aria-label="Jenis jualan"
        className="relative z-10 mx-auto mt-10 grid max-w-md grid-cols-2 gap-x-3 gap-y-4 lg:hidden"
      >
        {CHIPS.map((chip) => (
          <li key={chip.label}>
            <ChipPhoto chip={chip} size="size-16" pill={false} />
          </li>
        ))}
      </ul>
      <a
        href="#mengapa"
        aria-label="Gulir ke bawah"
        className="text-ink-soft hover:text-ink absolute bottom-3 left-1/2 hidden size-11 -translate-x-1/2 place-items-center rounded-full transition-colors sm:grid"
      >
        <ArrowDown aria-hidden className="lp-nudge size-5" />
      </a>
    </header>
  );
}
