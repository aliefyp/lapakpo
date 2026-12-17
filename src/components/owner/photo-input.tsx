"use client";

import { useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { compressImage } from "@/lib/image";
import { createBrowserSupabase } from "@/lib/supabase/browser";

/**
 * Pilih foto → dikompres di HP → diunggah ke folder toko di Storage.
 * Nilai yang dikirim form adalah path "toko/<store_id>/<file>".
 */
export function PhotoInput({
  name,
  storeId,
  initialPath,
  publicBase,
  label,
  prefix,
  onPick: onFile,
  onPathChange,
  noun = "foto",
  wide = false,
}: {
  name: string;
  storeId: string;
  initialPath: string | null;
  publicBase: string;
  label: string;
  prefix: string;
  /** Dipanggil dengan berkas asli sebelum dikompres, mis. untuk membaca isi QR. */
  onPick?: (file: File) => void;
  onPathChange?: (path: string) => void;
  /** Sebutan di tombol dan pesan error, mis. "banner". */
  noun?: string;
  /** Pratinjau selebar form dan utuh (tidak dipotong persegi), untuk gambar seperti banner. */
  wide?: boolean;
}) {
  const [path, setPath] = useState(initialPath ?? "");
  const [status, setStatus] = useState<"idle" | "uploading" | "error">("idle");
  const input = useRef<HTMLInputElement>(null);

  async function onPick(file: File | undefined) {
    if (!file) return;
    onFile?.(file);
    setStatus("uploading");
    try {
      const blob = await compressImage(file);
      const objectPath = `${storeId}/${prefix}-${crypto.randomUUID()}.webp`;
      const { error } = await createBrowserSupabase()
        .storage.from("toko")
        .upload(objectPath, blob, { contentType: "image/webp" });
      if (error) throw error;
      setPath(`toko/${objectPath}`);
      onPathChange?.(`toko/${objectPath}`);
      setStatus("idle");
    } catch {
      setStatus("error");
    } finally {
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div>
      <p className="mb-1.5 font-semibold">{label}</p>
      <input type="hidden" name={name} value={path} />
      <div
        className={
          wide ? "flex flex-col items-start gap-2" : "flex items-center gap-3"
        }
      >
        {path ? (
          // eslint-disable-next-line @next/next/no-img-element -- pratinjau dari Supabase Storage
          <img
            src={`${publicBase}/${path}`}
            alt=""
            className={
              wide
                ? "bg-field max-h-72 w-full rounded-xl object-contain"
                : "size-20 rounded-xl object-cover"
            }
          />
        ) : (
          <div
            aria-hidden
            className={`bg-ground text-ink-soft grid place-items-center rounded-xl ${
              wide ? "aspect-[2/1] w-full" : "size-20"
            }`}
          >
            <ImagePlus className="size-6" />
          </div>
        )}
        <div
          className={
            wide
              ? "flex flex-wrap items-center gap-1"
              : "flex flex-col items-start gap-1"
          }
        >
          <label className="border-control bg-ground hover:bg-field has-focus-visible:outline-accent inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors has-focus-visible:outline-2">
            <ImagePlus aria-hidden className="size-4" />
            {status === "uploading"
              ? "Mengunggah…"
              : path
                ? `Ganti ${noun}`
                : `Pilih ${noun}`}
            <input
              ref={input}
              type="file"
              accept="image/*"
              className="sr-only"
              disabled={status === "uploading"}
              onChange={(e) => onPick(e.target.files?.[0])}
            />
          </label>
          {path && (
            <button
              type="button"
              onClick={() => {
                setPath("");
                onPathChange?.("");
              }}
              className="text-ink-soft hover:bg-field inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold"
            >
              <Trash2 aria-hidden className="size-4" />
              Hapus {noun}
            </button>
          )}
        </div>
      </div>
      {status === "error" && (
        <p className="text-danger mt-1.5 text-sm font-semibold">
          {noun[0].toUpperCase() + noun.slice(1)} gagal diunggah. Periksa sinyal
          lalu coba lagi.
        </p>
      )}
    </div>
  );
}
