"use client";

import { useState } from "react";
import { Check, CircleAlert, Copy } from "lucide-react";
import { secondaryButton } from "@/components/owner/ui";

export function CopyButton({
  text,
  label,
  className = secondaryButton,
  iconOnly = false,
}: {
  text: string;
  label: string;
  className?: string;
  /** Hanya ikon; teks label jadi sr-only dan dipakai sebagai aria-label. */
  iconOnly?: boolean;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  return (
    <button
      type="button"
      onClick={async () => {
        let ok = true;
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          const area = document.createElement("textarea");
          area.value = text;
          document.body.append(area);
          area.select();
          ok = document.execCommand("copy");
          area.remove();
        }
        setState(ok ? "copied" : "failed");
        setTimeout(() => setState("idle"), ok ? 2000 : 4000);
      }}
      className={className}
      aria-label={iconOnly ? label : undefined}
      title={iconOnly ? label : undefined}
    >
      {state === "copied" ? (
        <Check aria-hidden className="size-4" />
      ) : state === "failed" ? (
        <CircleAlert aria-hidden className="text-danger size-4" />
      ) : (
        <Copy aria-hidden className="size-4" />
      )}
      <span aria-live="polite" className={iconOnly ? "sr-only" : undefined}>
        {state === "copied"
          ? "Tersalin"
          : state === "failed"
            ? "Gagal menyalin, tekan lama teksnya"
            : label}
      </span>
    </button>
  );
}
