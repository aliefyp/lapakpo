"use client";

import { useEffect, useRef, useState } from "react";
import { List, X } from "lucide-react";

/** Gulir ke bagian kategori; langsung (tanpa animasi) bila pemesan mematikan gerak. */
function jumpTo(id: string) {
  const target = document.getElementById(id);
  if (!target) return false;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({
    behavior: reduce ? "auto" : "smooth",
    block: "start",
  });
  history.replaceState(null, "", `#${id}`);
  return true;
}

/**
 * Navigasi cepat ke kategori (pola Grab/GoFood): chip yang menempel di atas, ketuk untuk
 * melompat ke kategorinya, dan chip kategori yang sedang terlihat menyala saat menggulir.
 */
export function CategoryNav({
  items,
}: {
  items: { id: string; label: string }[];
}) {
  const [current, setCurrent] = useState(items[0]?.id ?? "");
  const bar = useRef<HTMLDivElement>(null);
  // Sesudah chip diketuk, sorotan mengikuti pilihan itu selama halaman bergulir otomatis.
  const lockUntil = useRef(0);
  const key = items.map((i) => i.id).join(",");

  // Kategori teratas yang sudah melewati bilah ini dianggap sedang dibaca.
  useEffect(() => {
    const ids = key ? key.split(",") : [];
    const update = () => {
      if (Date.now() < lockUntil.current) return;
      const offset = (bar.current?.getBoundingClientRect().bottom ?? 0) + 8;
      let active = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= offset) active = id;
      }
      // Di ujung halaman kategori terakhir tak pernah sampai ke atas; anggap itu yang dibaca.
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4;
      setCurrent(atBottom ? ids[ids.length - 1] : active);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [key]);

  // Chip aktif selalu terlihat di bilah yang bisa digeser.
  useEffect(() => {
    bar.current
      ?.querySelector<HTMLElement>(`[data-target="${current}"]`)
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [current]);

  return (
    <nav aria-label="Kategori menu" className="t-catnav sticky top-0 z-10 mt-2">
      <div
        ref={bar}
        className="flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 py-2.5"
      >
        {items.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            data-target={item.id}
            aria-current={current === item.id ? "true" : undefined}
            onClick={(event) => {
              event.preventDefault();
              if (!jumpTo(item.id)) return;
              lockUntil.current = Date.now() + 1000;
              setCurrent(item.id);
            }}
            className="t-chip inline-flex h-10 shrink-0 items-center px-4 text-sm whitespace-nowrap"
          >
            {item.label}
          </a>
        ))}
      </div>
    </nav>
  );
}

/**
 * Tombol "Menu" melayang (pola GoFood): membuka daftar semua kategori beserta jumlah menunya;
 * pilih untuk melompat. `raised` menaikkan tombol di atas bar keranjang.
 */
export function CategoryMenu({
  items,
  raised,
}: {
  items: { id: string; label: string; count: number }[];
  raised: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
        className={`t-btn fixed left-1/2 z-30 inline-flex h-11 -translate-x-1/2 items-center gap-2 px-5 text-sm shadow-[0_10px_24px_-10px_rgb(0_0_0/0.55)] ${
          raised
            ? "bottom-[calc(6.5rem+env(safe-area-inset-bottom))]"
            : "bottom-[calc(1.25rem+env(safe-area-inset-bottom))]"
        }`}
      >
        <List aria-hidden className="size-4" />
        Menu
      </button>
      <dialog
        ref={dialog}
        aria-label="Kategori menu"
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
        className="t-sheet text-ink m-0 mt-auto w-full max-w-none p-0 backdrop:bg-black/45 sm:m-auto sm:max-w-sm"
      >
        <ul className="divide-line max-h-[60dvh] divide-y overflow-y-auto px-5 pt-3">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  dialog.current?.close();
                  // Tunggu dialog tertutup supaya gulir tidak terhalang kunci layar dialog.
                  requestAnimationFrame(() => jumpTo(item.id));
                }}
                className="flex min-h-14 w-full items-center gap-3 text-left"
              >
                <span className="t-title min-w-0 flex-1 truncate text-base">
                  {item.label}
                </span>
                <span className="text-ink-soft tabular-nums">{item.count}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="flex justify-center px-5 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="t-btn inline-flex h-11 items-center gap-2 px-5 text-sm"
          >
            <X aria-hidden className="size-4" />
            Tutup
          </button>
        </div>
      </dialog>
    </>
  );
}
