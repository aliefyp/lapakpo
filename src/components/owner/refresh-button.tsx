"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { textAction } from "@/components/owner/ui";

const clock = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
});

/**
 * Muat ulang data halaman (pesanan masuk dari link toko) tanpa memuat ulang seluruh halaman:
 * filter, pencarian dan posisi gulir tetap. Jam pembaruan terakhir tampil di sebelahnya.
 */
export function RefreshButton({ label = "Muat ulang" }: { label?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [at, setAt] = useState<Date | null>(null);

  return (
    <span className="flex items-center gap-1">
      <span
        aria-live="polite"
        className="text-ink-soft sr-only text-[0.8125rem] tabular-nums sm:not-sr-only"
      >
        {pending
          ? "Memuat…"
          : at
            ? `Diperbarui ${clock.format(at).replace(":", ".")}`
            : ""}
      </span>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(() => {
            router.refresh();
            setAt(new Date());
          })
        }
        className={`${textAction} disabled:opacity-70`}
      >
        <RefreshCw
          aria-hidden
          className={`size-4 ${pending ? "animate-spin" : ""}`}
        />
        {label}
      </button>
    </span>
  );
}
