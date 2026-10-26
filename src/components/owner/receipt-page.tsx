"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const PREF = "larisin:ukuran-invoice";
const PX_PER_MM = 96 / 25.4;

/**
 * Ukuran kertas struk thermal. Chrome tidak menerima tinggi "auto" di @page, jadi tinggi struk
 * diukur tepat sebelum mencetak (juga lewat Ctrl+P) dan dipasang sebagai ukuran halaman: satu
 * lembar sepanjang isinya, tanpa terpotong.
 */
export function ReceiptPageSize({
  targetId,
  paperMm,
}: {
  targetId: string;
  paperMm: number;
}) {
  useEffect(() => {
    const style = document.createElement("style");
    document.head.append(style);
    const fit = () => {
      const el = document.getElementById(targetId);
      if (!el) return;
      // Sisa lebar kertas jadi margin kiri-kanan; 4 mm ruang potong di bawah.
      const height = Math.ceil(el.scrollHeight / PX_PER_MM) + 8;
      style.textContent = `@media print { @page { size: ${paperMm}mm ${height}mm; margin: 2mm 0; } }`;
    };
    fit();
    window.addEventListener("beforeprint", fit);
    return () => {
      window.removeEventListener("beforeprint", fit);
      style.remove();
    };
  }, [targetId, paperMm]);
  return null;
}

/**
 * Ingat ukuran kertas terakhir di HP/laptop owner: owner yang memakai printer thermal tidak perlu
 * memilih ulang setiap membuka invoice.
 */
export function RememberPaper({
  current,
  explicit,
}: {
  current: string;
  explicit: boolean;
}) {
  const router = useRouter();
  useEffect(() => {
    try {
      if (explicit) {
        window.localStorage.setItem(PREF, current);
        return;
      }
      const saved = window.localStorage.getItem(PREF);
      if (saved && saved !== current) {
        const url = new URL(window.location.href);
        url.searchParams.set("ukuran", saved);
        router.replace(`${url.pathname}${url.search}`, { scroll: false });
      }
    } catch {
      // Penyimpanan diblokir: tetap pakai ukuran dari tautan.
    }
  }, [current, explicit, router]);
  return null;
}
