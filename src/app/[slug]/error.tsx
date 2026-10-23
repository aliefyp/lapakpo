"use client";

import { Attribution } from "@/components/attribution";

/** Gangguan membaca data toko (bukan toko yang tidak ada). */
export default function StoreError({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <>
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4">
        <h1 className="text-3xl font-extrabold [font-stretch:75%]">
          Toko belum bisa dimuat
        </h1>
        <p className="text-ink-soft mt-2">
          Ada gangguan saat mengambil data toko. Periksa sinyal lalu coba lagi
          beberapa saat lagi.
        </p>
        <button
          type="button"
          onClick={reset}
          className="bg-accent text-accent-ink mt-6 inline-flex h-12 w-fit items-center rounded-md px-5 font-bold"
        >
          Coba lagi
        </button>
      </main>
      <Attribution />
    </>
  );
}
