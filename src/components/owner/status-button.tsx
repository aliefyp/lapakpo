"use client";

import { useFormStatus } from "react-dom";

export function StatusSubmit({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="bg-accent text-accent-ink inline-flex h-11 flex-1 items-center justify-center rounded-md px-3 font-bold whitespace-nowrap disabled:opacity-60"
    >
      {pending ? "Menyimpan…" : children}
    </button>
  );
}
