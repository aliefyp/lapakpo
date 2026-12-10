"use client";

import { useRef, useState } from "react";
import { Alert } from "@/components/alert";
import { PhotoInput } from "@/components/owner/photo-input";
import { parseQris } from "@/lib/domain/qris";
import { decodeQrisImage } from "@/lib/qris-decode";

/**
 * Gambar QRIS toko. Isi kodenya dibaca dari gambar dan disimpan, supaya pemesan mendapat QRIS
 * dengan nominal tagihan yang sudah terisi (docs/qris.md). Gambar yang tak terbaca tetap tampil
 * apa adanya di halaman pesanan.
 */
export function QrisField({
  storeId,
  initialPath,
  initialPayload,
  publicBase,
}: {
  storeId: string;
  initialPath: string | null;
  initialPayload: string | null;
  publicBase: string;
}) {
  const [payload, setPayload] = useState(initialPayload ?? "");
  const [state, setState] = useState<"idle" | "reading" | "bad">("idle");
  const info = payload ? parseQris(payload) : null;

  // Hasil baca baru dipakai setelah gambarnya benar-benar terunggah, supaya payload tak pernah
  // berpasangan dengan gambar lain (mis. unggahan gagal, path lama tetap).
  const candidate = useRef<{ text: string | null } | null>(null);
  const uploaded = useRef(false);

  function settle() {
    if (!candidate.current || !uploaded.current) return;
    setPayload(candidate.current.text ?? "");
  }

  async function read(file: File) {
    candidate.current = null;
    uploaded.current = false;
    setPayload("");
    setState("reading");
    try {
      const text = await decodeQrisImage(file);
      const parsed = text ? parseQris(text) : null;
      candidate.current = { text: parsed ? text!.trim() : null };
      setState(parsed ? "idle" : "bad");
    } catch {
      candidate.current = { text: null };
      setState("bad");
    }
    settle();
  }

  return (
    <div>
      <PhotoInput
        name="payment_qris_path"
        storeId={storeId}
        initialPath={initialPath}
        publicBase={publicBase}
        label="Gambar QRIS (opsional)"
        prefix="qris"
        onPick={read}
        onPathChange={(path) => {
          if (!path) {
            candidate.current = null;
            uploaded.current = false;
            setPayload("");
            setState("idle");
          } else {
            uploaded.current = true;
            settle();
          }
        }}
      />
      <input type="hidden" name="payment_qris_payload" value={payload} />
      <div className="mt-2" aria-live="polite">
        {state === "reading" && (
          <p className="text-ink-soft text-sm">Membaca kode QRIS…</p>
        )}
        {state !== "reading" && info && (
          <Alert tone="success">
            QRIS terbaca{info.merchant ? ` (${info.merchant})` : ""}. Pemesan
            akan melihat QRIS dengan nominal tagihan yang sudah terisi.
          </Alert>
        )}
        {state === "bad" && (
          <Alert tone="warning" title="Kode QRIS tidak terbaca">
            Pemesan tetap melihat gambarnya, tapi harus mengetik nominal
            sendiri. Coba foto yang lebih jelas.
          </Alert>
        )}
        {state === "idle" && !info && initialPath && payload === "" && (
          <p className="text-ink-soft text-sm">
            Unggah ulang gambar QRIS agar nominal terisi otomatis.
          </p>
        )}
      </div>
    </div>
  );
}
