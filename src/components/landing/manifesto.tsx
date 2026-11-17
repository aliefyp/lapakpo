"use client";

import { useEffect, useRef } from "react";

const TEXT =
  "Chat menumpuk, kuota terlewat, rekap ditulis tangan. Lapak PO mengumpulkan semua pesanan dari satu link dan menyiapkan rekapnya. WhatsApp tetap rumah Anda.";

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
      aria-labelledby="mengapa"
      className="mx-auto w-full max-w-5xl py-6"
    >
      <h2 id="mengapa" className="sr-only">
        Mengapa Lapak PO
      </h2>
      <p
        ref={ref}
        className="lp-lit text-[clamp(1.5rem,3vw,2.25rem)] leading-[1.25] font-semibold tracking-[-0.02em]"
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
    </section>
  );
}
