"use client";

import { useEffect, useRef } from "react";

/**
 * Baris chip yang bisa digeser di HP. Sesudah berpindah filter, baris digeser supaya chip yang
 * terpilih (`aria-current`) terlihat, bukan tersembunyi di luar layar.
 */
export function ChipRow({
  className,
  children,
}: {
  className: string;
  children: React.ReactNode;
}) {
  const row = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const el = row.current;
    const current = el?.querySelector<HTMLElement>("[aria-current]");
    if (!el || !current) return;
    const left = current.offsetLeft - el.offsetLeft;
    if (left + current.offsetWidth > el.scrollLeft + el.clientWidth)
      el.scrollLeft = left - 16;
  });
  return (
    <ul ref={row} className={className}>
      {children}
    </ul>
  );
}
