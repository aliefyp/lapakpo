"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { PORTRAITS } from "./people";
import { Blob, Sparkle } from "./shapes";

const TEXT =
  "Chat menumpuk, kuota terlewat, rekap ditulis tangan. Lapak PO merapikan semua pesanan dan menghitung rekapnya. WhatsApp tetap buat ngobrol.";

/**
 * Satu pernyataan yang menyala kata demi kata saat halaman digulir. Tanpa skrip (atau saat gerak
 * dikurangi) semua kata langsung terbaca penuh: `--p` bawaannya 1 di landing.css.
 */
export function Manifesto() {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = (vh * 0.85 - rect.top) / (rect.height + vh * 0.35);
      el.style.setProperty("--p", String(Math.min(1, Math.max(0, p))));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const words = TEXT.split(" ");
  return (
    <section
      id="mengapa"
      aria-labelledby="mengapa-judul"
      className="grid scroll-mt-20 items-center gap-12 lg:grid-cols-12"
    >
      <h2 id="mengapa-judul" className="sr-only">
        Mengapa Lapak PO
      </h2>
      <p
        ref={ref}
        className="lp-lit text-[clamp(1.5rem,3vw,2.25rem)] leading-[1.25] font-semibold tracking-[-0.02em] lg:col-span-7"
      >
        {words.map((word, i) => (
          <span
            key={i}
            data-w
            style={{ "--i": i / words.length } as React.CSSProperties}
          >
            {word}{" "}
          </span>
        ))}
      </p>
      <div className="relative mx-auto w-full max-w-sm lg:col-span-4 lg:col-start-9 lg:max-w-none">
        <Blob className="text-tile-1 absolute -top-6 -right-4 w-20" />
        <Sparkle className="text-brand absolute bottom-10 -left-4 w-8" />
        <div className="bg-tile-3 relative aspect-[4/5] overflow-hidden rounded-[2rem]">
          <Image
            src={PORTRAITS[2].src}
            alt={PORTRAITS[2].alt}
            fill
            sizes="(min-width: 1024px) 30vw, 80vw"
            className={`object-cover ${PORTRAITS[2].fit}`}
          />
        </div>
        {/* Gelembung chat yang menumpuk di sekitar potret, bergoyang pelan. */}
        <ul
          aria-label="Contoh chat yang menumpuk"
          className="text-sm font-semibold"
        >
          {[
            ["Kak, masih ada?", "left-2 top-6 lg:-left-6", "0s"],
            ["Aku pesan 2 ya!", "right-2 top-[38%] lg:-right-5", "-1.2s"],
            ["Rekapnya mana, ya?", "left-2 bottom-8 lg:-left-4", "-2.4s"],
          ].map(([text, pos, delay]) => (
            <li
              key={text}
              className={`lp-bob bg-ground text-ink absolute rounded-2xl px-4 py-2.5 whitespace-nowrap ${pos}`}
              style={{ "--lp-d": delay } as React.CSSProperties}
            >
              {text}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
