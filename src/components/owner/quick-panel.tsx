"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

const FOCUSABLE =
  'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

/**
 * Keadaan panel aksi cepat di kartu pesanan (catat pembayaran, isi ongkir). Tertutup lewat
 * Escape atau ketukan di luar `root`; fokus kembali ke `trigger` bila fokus sedang di panel,
 * supaya pengguna keyboard dan pembaca layar tidak kehilangan tempatnya di daftar.
 */
export function useQuickPanel() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();

  const close = () => {
    const inside = root.current?.contains(document.activeElement);
    // Pemicu bisa hilang sesudah menyimpan (mis. tanda "ongkir belum diisi"); pakai tombol
    // pembuka kartunya sebagai gantinya.
    const card = root.current?.closest("article");
    setOpen(false);
    if (!inside) return;
    const restore = () => {
      if (document.activeElement && document.activeElement !== document.body)
        return;
      const target = trigger.current?.isConnected
        ? trigger.current
        : card?.querySelector<HTMLElement>("button[aria-expanded]");
      target?.focus();
    };
    requestAnimationFrame(restore);
    setTimeout(restore, 400);
  };

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const inside = root.current?.contains(document.activeElement);
      setOpen(false);
      if (inside) trigger.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return {
    open,
    toggle: () => (open ? close() : setOpen(true)),
    close,
    root,
    trigger,
    id,
  };
}

/**
 * Isi panel. Di HP: lembar dari bawah di atas tirai, fokus dikurung di dalamnya. Dari 640px:
 * menempel di bawah pemicunya, atau di atasnya bila ruang di bawah layar tidak cukup.
 */
export function QuickSheet({
  id,
  label,
  onClose,
  children,
}: {
  id: string;
  label: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [above, setAbove] = useState(false);
  const [sheet, setSheet] = useState(false);

  useLayoutEffect(() => {
    const el = panel.current;
    if (!el) return;
    const narrow = window.matchMedia("(max-width: 639px)").matches;
    setSheet(narrow);
    if (!narrow) {
      const rect = el.getBoundingClientRect();
      const trigger = el.parentElement?.getBoundingClientRect();
      setAbove(
        rect.bottom > window.innerHeight - 8 &&
          (trigger?.top ?? 0) > rect.height + 16,
      );
    }
    // Panel tanpa autoFocus (mis. pesanan sudah lunas) tetap menerima fokus.
    if (!el.contains(document.activeElement))
      el.querySelector<HTMLElement>(FOCUSABLE)?.focus();
  }, []);

  return (
    <>
      <div
        aria-hidden
        onClick={onClose}
        className="bg-sidebar/30 fixed inset-0 z-40 sm:hidden"
      />
      <div
        ref={panel}
        id={id}
        role="dialog"
        aria-label={label}
        aria-modal={sheet || undefined}
        onKeyDown={(e) => {
          if (!sheet || e.key !== "Tab") return;
          const items = [
            ...(panel.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []),
          ];
          if (items.length === 0) return;
          const first = items[0];
          const last = items[items.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }}
        className={`bg-ground shadow-float fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-50 rounded-3xl p-5 sm:absolute sm:inset-x-auto sm:left-0 sm:z-30 sm:w-[20.5rem] sm:rounded-2xl sm:p-4 ${
          above
            ? "sm:top-auto sm:bottom-full sm:mb-2"
            : "sm:top-full sm:bottom-auto sm:mt-2"
        }`}
      >
        {children}
      </div>
    </>
  );
}
