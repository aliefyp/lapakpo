"use client";

import { useState } from "react";
import { useToast } from "@/components/owner/toast";

type Outcome = void | { ok: boolean; message: string };

/** Aksi yang mengembalikan `{ ok, message }` ditampilkan sebagai toast. */
function useReport(action: () => Outcome | Promise<Outcome>) {
  const toast = useToast();
  return async () => {
    const result = await action();
    if (result)
      toast({ message: result.message, tone: result.ok ? "done" : "error" });
  };
}

/** Tombol sekali ketuk (Aktifkan) yang melaporkan hasilnya lewat toast. */
export function ActionButton({
  action,
  className,
  children,
}: {
  action: () => Outcome | Promise<Outcome>;
  className: string;
  children: React.ReactNode;
}) {
  const run = useReport(action);
  return (
    <form action={run}>
      <button type="submit" className={className}>
        {children}
      </button>
    </form>
  );
}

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
  action: () => Outcome | Promise<Outcome>;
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
  const run = useReport(action);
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
      action={run}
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
