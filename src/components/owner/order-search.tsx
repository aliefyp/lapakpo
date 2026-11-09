"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Search } from "lucide-react";

const DELAY = 300;

/**
 * Kolom cari di halaman owner (pesanan, pelanggan): hasil menyusul ketikan setelah jeda singkat,
 * Enter langsung mencari. Tanpa JavaScript tetap berupa form GET biasa ke `action`. `base` adalah
 * URL halaman saat ini tanpa `q`.
 */
export function OrderSearch({
  action,
  base,
  query,
  hidden = {},
  label = "Cari pesanan",
  placeholder = "Cari nama, kode, atau menu",
  className = "relative lg:w-64 xl:w-auto 2xl:w-64",
}: {
  action: string;
  base: string;
  query: string;
  hidden?: Record<string, string>;
  label?: string;
  placeholder?: string;
  className?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [value, setValue] = useState(query);
  // Kueri terakhir yang dikirim dari kolom ini, untuk membedakan gema navigasi sendiri dari
  // perubahan luar (mis. "Tampilkan semua") yang harus mengosongkan kolom.
  const [sent, setSent] = useState(query);
  const [seen, setSeen] = useState(query);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  if (query !== seen) {
    setSeen(query);
    if (query !== sent) {
      setValue(query);
      setSent(query);
    }
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  const go = (raw: string) => {
    clearTimeout(timer.current);
    const q = raw.trim().slice(0, 60);
    if (q === sent) return;
    setSent(q);
    const url = new URL(base, window.location.origin);
    if (q) url.searchParams.set("q", q);
    startTransition(() =>
      router.replace(`${url.pathname}${url.search}`, { scroll: false }),
    );
  };

  const Icon = pending ? LoaderCircle : Search;
  return (
    <form
      action={action}
      role="search"
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        go(value);
      }}
    >
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <Icon
        aria-hidden
        className={`text-ink-soft pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 ${pending ? "animate-spin" : ""}`}
      />
      <input
        type="search"
        name="q"
        value={value}
        onChange={(e) => {
          const next = e.target.value;
          setValue(next);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => go(next), DELAY);
        }}
        enterKeyHint="search"
        aria-label={label}
        placeholder={placeholder}
        className="bg-ground placeholder:text-ink-soft border-control focus:border-ink focus:ring-ink/10 h-11 w-full rounded-full border pr-4 pl-10 text-base focus:ring-3 focus:outline-none sm:text-sm"
      />
    </form>
  );
}
