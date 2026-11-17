"use client";

import { useEffect, useRef } from "react";

/**
 * Bagian halaman naik pelan saat masuk layar, sekali saja. Disembunyikan hanya setelah skrip
 * berjalan, jadi tanpa skrip isinya tetap terlihat; gerak mati bila pengguna meminta gerak
 * dikurangi (CSS di landing.css).
 */
export function Reveal({
  children,
  delay = 0,
  className = "",
  as: Tag = "div",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "section" | "li" | "p" | "h2";
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;
    el.setAttribute("data-lp-armed", "");
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.setAttribute("data-lp-in", "");
        io.disconnect();
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const Component = Tag as React.ElementType;
  return (
    <Component
      ref={ref}
      className={className}
      style={{ "--lp-delay": `${delay}ms` } as React.CSSProperties}
    >
      {children}
    </Component>
  );
}
