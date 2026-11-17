import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PhoneMock } from "./phone-mock";
import { Scallop } from "./scallop";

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
    position: "left-[4%] top-[14%]",
    fit: "object-[85%_88%]",
    shift: "-70px",
    delay: "0s",
  },
  {
    src: "/landing/kaos.jpg",
    label: "Kaos",
    note: "baju, ukuran S–XL",
    position: "left-[11%] top-[50%]",
    fit: "object-[30%_50%]",
    shift: "-30px",
    delay: "-1.8s",
  },
  {
    src: "/landing/toples-tokyo.jpg",
    label: "Camilan Tokyo",
    note: "jastip",
    position: "right-[4%] top-[12%]",
    fit: "object-[50%_40%]",
    shift: "-60px",
    delay: "-3.2s",
  },
  {
    src: "/landing/keramik.jpg",
    label: "Gerabah",
    note: "kerajinan",
    position: "right-[10%] top-[48%]",
    fit: "object-center",
    shift: "-26px",
    delay: "-4.4s",
  },
];

const WORDS = ["Pre-order", "rapi,", "tanpa", "rekap", "chat."];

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
    <header className="relative pb-[18px]">
      <div className="bg-brand-soft text-ink relative overflow-hidden rounded-t-[2rem] px-4 pt-14 lg:px-8 lg:pt-20">
        <div className="relative z-10 mx-auto max-w-3xl text-center">
          <h1 className="text-[clamp(2rem,5.6vw,4.75rem)] leading-[1] font-extrabold tracking-[-0.035em] text-balance">
            {WORDS.map((word, i) => (
              <span key={word}>
                <span
                  className="lp-word"
                  style={{ "--n": i } as React.CSSProperties}
                >
                  {word}
                </span>
                {i < WORDS.length - 1 ? " " : ""}
              </span>
            ))}
          </h1>
          <p className="mx-auto mt-5 max-w-[36rem] text-lg leading-relaxed">
            Satu link toko untuk PO makanan, baju, jastip, atau apa pun yang
            Anda jual. Pesanan masuk ke WhatsApp, rekapnya kami hitungkan.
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

        {/* Layar lebar: jenis jualan mengambang di kiri dan kanan, bergeser berbeda saat digulir. */}
        <ul aria-label="Jenis jualan" className="hidden lg:block">
          {CHIPS.map((chip) => (
            <li key={chip.label} className={`absolute ${chip.position}`}>
              <div
                className="lp-par"
                style={{ "--lp-shift": chip.shift } as React.CSSProperties}
              >
                <div
                  className="lp-float"
                  style={{ animationDelay: chip.delay }}
                >
                  <ChipPhoto chip={chip} size="size-[5.5rem]" />
                </div>
              </div>
            </li>
          ))}
        </ul>
        <ul
          aria-label="Jenis jualan"
          className="relative z-10 mx-auto mt-8 grid max-w-md grid-cols-2 gap-x-3 gap-y-4 lg:hidden"
        >
          {CHIPS.map((chip) => (
            <li key={chip.label}>
              <ChipPhoto chip={chip} size="size-16" pill={false} />
            </li>
          ))}
        </ul>

        <div className="relative z-10 mx-auto mt-10 h-[16rem] w-[19rem] overflow-hidden lg:h-[18rem]">
          <div className="lp-phone">
            <PhoneMock />
          </div>
        </div>
      </div>
      <Scallop
        radius={18}
        className="text-brand-soft absolute right-0 bottom-0 left-0"
      />
    </header>
  );
}
