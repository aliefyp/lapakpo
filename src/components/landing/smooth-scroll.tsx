"use client";

import { useEffect } from "react";

/**
 * Tautan # di landing bergulir halus, hanya selama landing tampil. Lewat efek, bukan CSS: halaman
 * yang ditinggalkan tetap ada di DOM dalam keadaan tersembunyi, jadi selektor akan ikut berlaku di
 * halaman lain.
 */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const { style } = document.documentElement;
    style.scrollBehavior = "smooth";
    return () => {
      style.scrollBehavior = "";
    };
  }, []);
  return null;
}
