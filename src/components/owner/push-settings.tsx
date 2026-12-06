"use client";

import { useState } from "react";
import { removeDevice, sendTestPush } from "@/app/dashboard/notifikasi/actions";
import { ActionButton } from "./confirm-button";
import { sectionTitle } from "./fields";
import { Pill, Saving, primaryButton, secondaryButton } from "./ui";
import { useToast } from "./toast";
import { usePush } from "./use-push";

export type PushDevice = {
  id: string;
  endpoint: string;
  device_label: string;
};

/** Bagian Notifikasi di halaman Toko: perangkat ini, tombol tes, dan perangkat lain. */
export function PushSettings({
  publicKey,
  devices,
}: {
  publicKey: string;
  devices: PushDevice[];
}) {
  const toast = useToast();
  const { status, endpoint, busy, enable, disable } = usePush(
    publicKey,
    devices.map((d) => d.endpoint),
  );
  const [testing, setTesting] = useState(false);
  const others = devices.filter((d) => d.endpoint !== endpoint);

  async function test() {
    setTesting(true);
    try {
      const result = await sendTestPush();
      toast({ message: result.message, tone: result.ok ? "done" : "error" });
    } finally {
      setTesting(false);
    }
  }

  return (
    <section
      aria-labelledby="notifikasi"
      className="border-line mt-10 border-t pt-8"
    >
      <h2 id="notifikasi" className={sectionTitle}>
        Notifikasi
      </h2>
      <p className="text-ink-soft mt-1 mb-4 text-sm">
        Pemberitahuan di HP saat ada pesanan baru dari link toko.
      </p>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-sm font-medium">Perangkat ini</span>
        {status === "active" && <Pill tone="positive">Aktif</Pill>}
        {status === "ready" && <Pill tone="neutral">Belum aktif</Pill>}
        {status === "denied" && <Pill tone="negative">Diblokir</Pill>}
      </div>

      {status === "denied" && (
        <p className="text-ink-soft mt-2 text-sm">
          Izin notifikasi diblokir di browser ini. Buka pengaturan situs (ikon
          di kolom alamat), lalu izinkan Notifikasi untuk Lapak PO.
        </p>
      )}
      {status === "ios-install" && (
        <p className="text-ink-soft mt-2 text-sm">
          Di iPhone, pasang Lapak PO ke layar utama dulu (Bagikan, lalu
          Tambahkan ke Layar Utama), buka dari ikonnya, lalu aktifkan di sini.
        </p>
      )}
      {status === "unsupported" && (
        <p className="text-ink-soft mt-2 text-sm">
          Browser ini belum mendukung notifikasi. Coba Chrome atau Safari versi
          terbaru.
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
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
        {status === "active" && (
          <button
            type="button"
            onClick={disable}
            disabled={busy}
            className={secondaryButton}
          >
            {busy ? <Saving>Mematikan…</Saving> : "Matikan"}
          </button>
        )}
        {devices.length > 0 && (
          <button
            type="button"
            onClick={test}
            disabled={testing}
            className={secondaryButton}
          >
            {testing ? <Saving>Mengirim…</Saving> : "Kirim tes"}
          </button>
        )}
      </div>

      {others.length > 0 && (
        <div className="mt-6">
          <h3 className="text-ink-soft text-xs font-semibold">
            Perangkat lain
          </h3>
          <ul className="divide-rule mt-2 divide-y">
            {others.map((device) => (
              <li
                key={device.id}
                className="flex items-center gap-3 py-2 text-sm"
              >
                <span className="min-w-0 flex-1 truncate">
                  {device.device_label || "Perangkat"}
                </span>
                <ActionButton
                  action={() => removeDevice(device.id)}
                  className="text-ink-soft hover:bg-active hover:text-ink inline-flex h-10 items-center rounded-full px-3 text-sm font-medium transition-colors"
                >
                  Hapus
                </ActionButton>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
