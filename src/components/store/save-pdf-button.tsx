"use client";

import { FileDown } from "lucide-react";

/**
 * Membuka dialog cetak browser; pemesan memilih "Simpan sebagai PDF" di sana. Judul halaman
 * sementara diganti supaya nama file PDF-nya berisi kode pesanan.
 */
export function SavePdfButton({ filename }: { filename: string }) {
  return (
    <button
      type="button"
      onClick={() => {
        const title = document.title;
        document.title = filename;
        window.addEventListener(
          "afterprint",
          () => {
            document.title = title;
          },
          { once: true },
        );
        window.print();
      }}
      className="t-btn-line mt-3 flex h-12 w-full items-center justify-center gap-2 print:hidden"
    >
      <FileDown aria-hidden className="size-5" />
      Simpan sebagai PDF
    </button>
  );
}
