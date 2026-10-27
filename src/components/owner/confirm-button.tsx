"use client";

import { useState } from "react";

/**
 * Aksi yang mudah tersentuh tanpa sengaja (keluar, sembunyikan menu) meminta satu konfirmasi di
 * tempat: tombol pertama berganti menjadi pertanyaan dengan "Ya" dan "Batal".
 */
export function ConfirmButton({
  action,
  label,
  question,
  confirmLabel,
  icon,
  className,
  stack = false,
  tone = "light",
}: {
  action: () => void | Promise<void>;
  label: string;
  question: string;
  confirmLabel: string;
  icon?: React.ReactNode;
  className: string;
  stack?: boolean;
  /** "dark" untuk tombol di panel navy. */
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        className={className}
      >
        {icon}
        {label}
      </button>
    );
  return (
    <form
      action={action}
      className={`flex gap-2 ${stack ? "flex-col items-stretch" : "flex-wrap items-center"}`}
    >
      <span
        className={`text-sm font-medium ${dark ? "text-sidebar-ink px-1" : "text-ink"}`}
        role="alert"
      >
        {question}
      </span>
      <span className="flex gap-2">
        <button
          type="submit"
          autoFocus
          className={`inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold ${dark ? "bg-brand text-brand-ink hover:bg-brand/90" : "bg-accent text-accent-ink hover:bg-accent/90"}`}
        >
          {confirmLabel}
        </button>
        <button
          type="button"
          onClick={() => setAsking(false)}
          className={`inline-flex h-10 items-center rounded-full border px-4 text-sm font-semibold ${dark ? "text-sidebar-ink border-sidebar-edge hover:bg-sidebar-hover" : "border-control hover:bg-field"}`}
        >
          Batal
        </button>
      </span>
    </form>
  );
}
