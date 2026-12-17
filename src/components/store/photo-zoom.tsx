"use client";

import { useRef } from "react";
import { X } from "lucide-react";

/**
 * Foto menu yang bisa diklik untuk dilihat lebih besar. Miniatur tetap memakai kelas t-photo supaya
 * tata letak tema tidak berubah; lightbox memakai <dialog> bawaan seperti lembar lain, sehingga
 * Esc dan fokus ditangani peramban, dan ketukan di luar foto menutupnya.
 */
export function PhotoZoom({
  src,
  name,
  label = "foto",
  wide = false,
}: {
  src: string;
  name: string;
  label?: "foto" | "banner";
  /** Gambar selebar kolom dan utuh (banner PO), bukan miniatur menu. */
  wide?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        aria-label={`Lihat ${label} ${name}`}
        onClick={() => dialog.current?.showModal()}
        className={`focus-visible:outline-accent block shrink-0 cursor-zoom-in rounded-(--t-radius) focus-visible:outline-2 focus-visible:outline-offset-2 ${
          wide ? "bg-field min-h-24 w-full overflow-hidden" : ""
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- foto menu dari Supabase Storage */}
        <img
          src={src}
          alt=""
          loading={wide ? "eager" : "lazy"}
          decoding="async"
          className={wide ? "mx-auto max-h-[28rem] max-w-full" : "t-photo"}
        />
      </button>
      <dialog
        ref={dialog}
        aria-label={`${label === "banner" ? "Banner" : "Foto"} ${name}`}
        onClick={(e) => {
          // Ketukan di luar foto (latar tirai) menutup.
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
        className="m-auto bg-transparent p-0 backdrop:bg-black/80"
      >
        <div className="relative flex h-[min(85dvh,40rem)] w-[min(92vw,40rem)] items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- foto menu dari Supabase Storage */}
          <img
            src={src}
            alt={name}
            className="max-h-full max-w-full rounded-2xl object-contain"
          />
          <button
            type="button"
            aria-label={`Tutup ${label}`}
            onClick={() => dialog.current?.close()}
            className="absolute top-2 right-2 grid size-11 place-items-center rounded-full bg-black/60 text-white hover:bg-black/75"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>
      </dialog>
    </>
  );
}
