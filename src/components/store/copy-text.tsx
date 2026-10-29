"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Tombol salin kecil di halaman pemesan (ikut gaya tema lewat t-btn-line). */
export function CopyText({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          // Clipboard diblokir: pemesan masih bisa menekan lama teksnya.
        }
      }}
      aria-label={copied ? `${label} tersalin` : label}
      className="t-btn-line inline-flex h-9 shrink-0 items-center gap-1.5 px-3 text-sm print:hidden"
    >
      {copied ? (
        <Check aria-hidden className="size-4" />
      ) : (
        <Copy aria-hidden className="size-4" />
      )}
      <span aria-live="polite">{copied ? "Tersalin" : "Salin"}</span>
    </button>
  );
}
