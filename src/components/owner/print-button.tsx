"use client";

import { Printer } from "lucide-react";
import { primaryButton } from "@/components/owner/ui";

/** Membuka dialog cetak browser; di sana owner juga bisa memilih "Simpan sebagai PDF". */
export function PrintButton({ label = "Cetak invoice" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={primaryButton}
    >
      <Printer aria-hidden className="size-4" />
      {label}
    </button>
  );
}
