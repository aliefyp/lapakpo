"use client";

import { useId, useState, useTransition } from "react";
import {
  commitMenuImport,
  previewMenuImport,
  type PreviewResult,
} from "@/app/dashboard/menu/impor/actions";
import { formatRupiah } from "@/lib/domain/format";

/**
 * Langkah 2 dan 3 impor: pilih berkas, lalu periksa pratinjau (menu baru, yang dilewati, dan baris
 * yang salah) sebelum mengimpor. Tidak ada yang disimpan sebelum tombol impor ditekan.
 */
export function MenuImportForm() {
  const [result, setResult] = useState<PreviewResult | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputId = useId();

  const onPick = (file: File | undefined) => {
    setResult(null);
    setFileName(file?.name ?? null);
    if (!file) return;
    const form = new FormData();
    form.set("file", file);
    startTransition(async () => {
      setResult(await previewMenuImport(form));
    });
  };

  const ready = result?.ok ? result : null;
  const plan = ready?.plan ?? null;
  const count = plan?.items.length ?? 0;

  return (
    <form action={commitMenuImport} className="space-y-8">
      <section aria-labelledby={`${inputId}-langkah`} className="space-y-3">
        <h2
          id={`${inputId}-langkah`}
          className="text-ink-soft text-sm font-semibold"
        >
          2. Unggah berkas
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor={inputId} className="cursor-pointer">
            <input
              id={inputId}
              type="file"
              name="file"
              accept=".xlsx"
              required
              onChange={(e) => onPick(e.currentTarget.files?.[0])}
              className="peer sr-only"
            />
            <span className="inline-flex h-11 items-center rounded-full bg-[#1f2030] px-5 font-semibold text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#1f2030]">
              Pilih berkas
            </span>
          </label>
          <span className="text-ink-soft text-sm">
            {fileName ?? "Belum ada berkas dipilih"}
          </span>
        </div>
        {pending && <p className="text-ink-soft text-sm">Membaca berkas…</p>}
        {result && !result.ok && (
          <p
            role="alert"
            className="rounded-xl bg-[#ffe0dd] p-3 text-sm font-medium text-[#8a1c1e]"
          >
            {result.error}
          </p>
        )}
      </section>

      {plan && (
        <>
          <section aria-labelledby="langkah-3" className="space-y-5">
            <h2 id="langkah-3" className="text-ink-soft text-sm font-semibold">
              3. Periksa, lalu impor
            </h2>

            <div>
              <h3 className="font-bold">
                {count > 0
                  ? `${count} menu akan diimpor`
                  : "Tidak ada menu yang bisa diimpor"}
              </h3>
              {plan.items.length > 0 && (
                <ul className="mt-2 divide-y divide-[#efefea] rounded-xl border border-[#e6e6e0] bg-white">
                  {plan.items.map((item) => (
                    <li key={item.name} className="px-4 py-3">
                      <p className="font-semibold">{item.name}</p>
                      <p className="text-ink-soft text-sm">
                        {item.kind === "single"
                          ? formatRupiah(item.price)
                          : `${item.label}: ${item.variants.map((v) => `${v.name} ${formatRupiah(v.price)}`).join(", ")}`}
                        {item.category ? ` · ${item.category}` : ""}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              {ready && ready.newCategories.length > 0 && (
                <p className="text-ink-soft mt-2 text-sm">
                  Kategori baru yang akan dibuat:{" "}
                  {ready.newCategories.join(", ")}.
                </p>
              )}
            </div>

            {plan.skipped.length > 0 && (
              <div>
                <h3 className="font-bold">
                  {plan.skipped.length} menu dilewati (sudah ada di toko)
                </h3>
                <ul className="text-ink-soft mt-2 list-disc pl-5 text-sm">
                  {plan.skipped.map((s) => (
                    <li key={s.name}>{s.name}</li>
                  ))}
                </ul>
              </div>
            )}

            {plan.errors.length > 0 && (
              <div>
                <h3 className="font-bold text-[#8a1c1e]">
                  {plan.errors.length} baris salah, tidak diimpor
                </h3>
                <ul className="mt-2 space-y-1 text-sm">
                  {plan.errors.map((e, i) => (
                    <li key={`${e.row}-${i}`}>
                      {e.name ? (
                        <>
                          <span className="font-semibold">{e.name}</span>{" "}
                          <span className="text-ink-soft">(baris {e.row})</span>
                          : {e.message}
                        </>
                      ) : (
                        <>
                          Baris {e.row}: {e.message}
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Bar impor lengket di atas navigasi bawah (4rem) di mobile, di bawah layar di desktop. */}
          <div className="border-line bg-frame sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] -mx-4 border-t px-4 pt-3 pb-3 lg:bottom-0 lg:-mx-0 lg:px-0">
            <button
              type="submit"
              disabled={count === 0}
              className="h-12 w-full rounded-full bg-[#1f2030] px-6 font-semibold text-white disabled:bg-[#c9c9c2] sm:w-auto"
            >
              Impor {count} menu
            </button>
          </div>
        </>
      )}
    </form>
  );
}
