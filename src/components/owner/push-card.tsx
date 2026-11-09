"use client";

import { useSyncExternalStore } from "react";
import { BellRing } from "lucide-react";
import { Saving, Tile, card, primaryButton, textAction } from "./ui";
import { usePush } from "./use-push";

const DISMISS_KEY = "larisin_push_dismissed";

const listeners = new Set<() => void>();
let dismissedInMemory = false;

function subscribeDismissed(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function readDismissed() {
  try {
    return dismissedInMemory || localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    // Penyimpanan diblokir: hanya diingat selama halaman terbuka.
    return dismissedInMemory;
  }
}

function dismiss() {
  dismissedInMemory = true;
  try {
    localStorage.setItem(DISMISS_KEY, "1");
  } catch {
    // Tidak bisa mengingat; cukup sembunyikan sekarang.
  }
  listeners.forEach((listener) => listener());
}

/**
 * Ajakan di Dashboard untuk mengaktifkan notifikasi pesanan baru. Izin browser baru diminta saat
 * tombolnya ditekan. Tidak tampil bila browser tidak mendukung, perangkat sudah aktif, atau owner
 * menekan Nanti (diingat per perangkat).
 */
export function PushCard({
  publicKey,
  endpoints,
}: {
  publicKey: string;
  endpoints: string[];
}) {
  const { status, busy, enable } = usePush(publicKey, endpoints);
  const dismissed = useSyncExternalStore(
    subscribeDismissed,
    readDismissed,
    // Di server dan saat hidrasi dianggap sudah disembunyikan, supaya tidak berkedip.
    () => true,
  );

  if (dismissed) return null;
  if (status === "checking" || status === "unsupported" || status === "active")
    return null;

  return (
    <section
      aria-labelledby="notifikasi-judul"
      className={`${card} flex flex-col gap-4 p-4 sm:p-5`}
    >
      <div className="flex items-start gap-3">
        <Tile index={1}>
          <BellRing className="size-[1.125rem]" strokeWidth={1.75} />
        </Tile>
        <div className="min-w-0 flex-1">
          <h2 id="notifikasi-judul" className="text-base font-semibold">
            Aktifkan notifikasi pesanan baru
          </h2>
          <p className="text-ink-soft mt-1 text-sm">
            {status === "denied"
              ? "Notifikasi diblokir di browser ini. Buka pengaturan situs (ikon di kolom alamat), lalu izinkan Notifikasi untuk Lapak PO."
              : status === "ios-install"
                ? "Di iPhone, notifikasi hanya jalan bila Lapak PO dipasang ke layar utama."
                : "Dapat pemberitahuan di HP saat pemesan menekan Pesan, walau Lapak PO sedang tertutup."}
          </p>
          {status === "ios-install" && (
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm">
              <li>Ketuk tombol Bagikan di Safari.</li>
              <li>Pilih Tambahkan ke Layar Utama.</li>
              <li>
                Buka Lapak PO dari ikon di layar utama, lalu aktifkan di sini.
              </li>
            </ol>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-2 sm:justify-end">
        <button
          type="button"
          className={textAction}
          onClick={() => {
            dismiss();
          }}
        >
          Nanti
        </button>
        {status === "ready" && (
          <button
            type="button"
            onClick={enable}
            disabled={busy}
            className={primaryButton}
          >
            {busy ? <Saving>Mengaktifkan…</Saving> : "Aktifkan notifikasi"}
          </button>
        )}
      </div>
    </section>
  );
}
