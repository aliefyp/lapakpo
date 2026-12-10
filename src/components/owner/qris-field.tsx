"use client";

import { useState } from "react";
import { CheckCircle2, TriangleAlert } from "lucide-react";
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

  async function read(file: File) {
    setState("reading");
    try {
      const text = await decodeQrisImage(file);
      const parsed = text ? parseQris(text) : null;
      setPayload(parsed ? text!.trim() : "");
      setState(parsed ? "idle" : "bad");
    } catch {
      setPayload("");
      setState("bad");
    }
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
            setPayload("");
            setState("idle");
          }
        }}
      />
      <input type="hidden" name="payment_qris_payload" value={payload} />
      <div role="status" className="mt-2 text-sm">
        {state === "reading" && (
          <p className="text-ink-soft">Membaca kode QRIS…</p>
        )}
        {state !== "reading" && info && (
          <p className="text-pill-positive-ink flex items-start gap-1.5 font-medium">
            <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span>
              QRIS terbaca{info.merchant ? ` (${info.merchant})` : ""}. Pemesan
              akan melihat QRIS dengan nominal tagihan yang sudah terisi.
            </span>
          </p>
        )}
        {state === "bad" && (
          <p className="text-pill-warning-ink flex items-start gap-1.5 font-medium">
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span>
              Kode QRIS tidak terbaca dari gambar ini. Pemesan tetap melihat
              gambarnya, tapi harus mengetik nominal sendiri. Coba foto yang
              lebih jelas.
            </span>
          </p>
        )}
        {state === "idle" && !info && initialPath && payload === "" && (
          <p className="text-ink-soft">
            Unggah ulang gambar QRIS agar nominal terisi otomatis.
          </p>
        )}
      </div>
    </div>
  );
}
