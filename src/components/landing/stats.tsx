import { Reveal } from "./reveal";
import { Scallop } from "./scallop";

type Tile = {
  figure: string;
  caption: string;
  tone: string;
  text: string;
  scallop: string;
  layout: string;
};

/** Tiga fakta produk (bukan angka bisnis), tiap petak bertepi gelombang dengan tinggi berbeda. */
const TILES: Tile[] = [
  {
    figure: "1",
    caption: "link toko untuk semua PO dan semua pelanggan.",
    tone: "bg-brand",
    text: "text-brand-ink",
    scallop: "text-brand",
    layout: "md:col-span-2 lg:col-span-6 lg:min-h-[26rem]",
  },
  {
    figure: "0",
    caption: "akun yang perlu dibuat pemesan.",
    tone: "bg-sidebar",
    text: "text-sidebar-ink",
    scallop: "text-sidebar",
    layout: "lg:col-span-3 lg:mt-24 lg:min-h-[17rem]",
  },
  {
    figure: "Rp0",
    caption: "biaya selama masa awal.",
    tone: "bg-tile-3",
    text: "text-ink",
    scallop: "text-tile-3",
    layout: "lg:col-span-3 lg:mt-44 lg:min-h-[13rem]",
  },
];

export function Stats() {
  return (
    <section aria-labelledby="ringan">
      <h2
        id="ringan"
        className="text-[clamp(1.75rem,3.6vw,3.25rem)] leading-[1.02] font-extrabold tracking-[-0.03em]"
      >
        Ringan sejak awal
      </h2>
      <ul className="mt-6 grid items-start gap-x-3 gap-y-6 pb-[18px] md:grid-cols-2 lg:grid-cols-12">
        {TILES.map((tile, i) => (
          <Reveal
            as="li"
            delay={i * 90}
            key={tile.figure}
            className={`relative ${tile.layout}`}
          >
            <div
              className={`flex h-full flex-col justify-between gap-12 rounded-t-[2rem] p-6 lg:min-h-[inherit] ${tile.tone} ${tile.text}`}
            >
              <p className="text-[clamp(2rem,5.6vw,4.75rem)] leading-none font-extrabold tracking-[-0.04em] tabular-nums">
                {tile.figure}
              </p>
              <p className="max-w-[22ch] text-lg leading-snug font-medium">
                {tile.caption}
              </p>
            </div>
            <Scallop radius={18} className={`block ${tile.scallop}`} />
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
