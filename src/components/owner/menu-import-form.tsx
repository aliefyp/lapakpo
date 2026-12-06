"use client";

import { useId, useState, useTransition } from "react";
import {
  commitMenuImport,
  previewMenuImport,
  type PreviewResult,
} from "@/app/dashboard/menu/impor/actions";
import { formatRupiah } from "@/lib/domain/format";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import type { ImportItem } from "@/lib/menu-import/parse";

/**
 * Impor menu dalam satu form. Kiri: menyiapkan dan mengunggah berkas. Kanan: pratinjau (menu yang
 * akan diimpor, yang dilewati, dan baris yang salah) dengan tombol impor. Tidak ada yang disimpan
 * sebelum tombol impor ditekan.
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

  // Pratinjau dikelompokkan: kategori, lalu menu, lalu varian. Urut kemunculan pertama.
  const groups = new Map<string, ImportItem[]>();
  for (const item of plan?.items ?? []) {
    const key = item.category ?? "Tanpa kategori";
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }

  return (
    <form
      action={commitMenuImport}
      className="grid gap-10 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-14"
    >
      <section aria-labelledby={`${inputId}-siapkan`} className="space-y-8">
        <h2 id={`${inputId}-siapkan`} className="text-lg font-bold">
          Siapkan berkas
        </h2>

        <div className="space-y-3">
          <h3 className="text-ink-soft text-sm font-semibold">
            1. Unduh template
          </h3>
          <p className="text-ink-soft text-sm leading-relaxed">
            Isi satu baris untuk satu menu. Untuk menu bervarian, buat satu
            baris per varian dengan nama menu yang sama. Foto menu ditambahkan
            manual setelah impor.
          </p>
          <a
            href="/dashboard/menu/impor/template"
            download
            className="border-line bg-ground inline-flex h-11 items-center gap-2 rounded-full border px-5 font-semibold"
          >
            <Download aria-hidden className="size-4" />
            Unduh template Excel
          </a>
        </div>

        <div className="space-y-3">
          <h3 className="text-ink-soft text-sm font-semibold">
            2. Unggah berkas
          </h3>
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
              <span className="border-line bg-ground peer-focus-visible:outline-ink inline-flex h-11 items-center gap-2 rounded-full border px-5 font-semibold peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2">
                <FileSpreadsheet aria-hidden className="size-4" />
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
              className="bg-pill-negative text-pill-negative-ink rounded-xl p-3 text-sm font-medium"
            >
              {result.error}
            </p>
          )}
        </div>
      </section>

      <section
        aria-labelledby={`${inputId}-pratinjau`}
        aria-live="polite"
        className="border-line bg-ground min-w-0 space-y-8 rounded-2xl border p-5 sm:p-6"
      >
        <h2
          id={`${inputId}-pratinjau`}
          className="border-rule -mx-5 border-b px-5 pb-3 text-lg font-bold sm:-mx-6 sm:px-6"
        >
          Pratinjau
        </h2>

        {!plan && (
          <p className="text-ink-soft text-sm leading-relaxed">
            Menu yang akan diimpor muncul di sini setelah berkas dipilih. Tidak
            ada yang disimpan sebelum Anda menekan tombol impor.
          </p>
        )}

        {plan && (
          <>
            <div className="space-y-6">
              <p
                className={`inline-flex w-fit items-center rounded-full px-3 py-1 text-sm font-semibold ${count > 0 ? "bg-pill-positive text-pill-positive-ink" : "bg-pill-neutral text-pill-neutral-ink"}`}
              >
                {count > 0
                  ? `${count} menu akan diimpor`
                  : "Tidak ada menu yang bisa diimpor"}
              </p>

              {[...groups].map(([category, items]) => (
                <div key={category} className="space-y-3">
                  <h3 className="text-ink-soft flex items-baseline gap-2 text-sm font-semibold">
                    {category}
                    <span className="text-ink-soft text-xs font-normal">
                      {items.length} menu
                    </span>
                  </h3>
                  <ul className="bg-frame divide-rule border-line divide-y rounded-xl border">
                    {items.map((item) => (
                      <li key={item.name} className="px-4 py-3">
                        {item.kind === "single" ? (
                          <div className="flex items-baseline justify-between gap-3">
                            <p className="font-semibold">{item.name}</p>
                            <p className="text-ink-soft text-sm tabular-nums">
                              {formatRupiah(item.price)}
                            </p>
                          </div>
                        ) : (
                          <>
                            <p className="font-semibold">{item.name}</p>
                            <p className="text-ink-soft text-xs">
                              Varian {item.label.toLowerCase()}
                            </p>
                            <ul className="mt-2 space-y-1 text-sm">
                              {item.variants.map((v) => (
                                <li
                                  key={v.name}
                                  className="flex items-baseline justify-between gap-3 pl-3"
                                >
                                  <span>{v.name}</span>
                                  <span className="text-ink-soft tabular-nums">
                                    {formatRupiah(v.price)}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              {ready && ready.newCategories.length > 0 && (
                <p className="text-ink-soft text-sm">
                  Kategori baru yang akan dibuat:{" "}
                  {ready.newCategories.join(", ")}.
                </p>
              )}
            </div>

            {plan.skipped.length > 0 && (
              <div className="bg-pill-warning text-pill-warning-ink space-y-2 rounded-xl p-4">
                <h3 className="font-bold">
                  {plan.skipped.length} menu dilewati, sudah ada di toko
                </h3>
                <ul className="list-disc pl-5 text-sm">
                  {plan.skipped.map((s) => (
                    <li key={s.name}>{s.name}</li>
                  ))}
                </ul>
              </div>
            )}

            {plan.errors.length > 0 && (
              <div className="bg-pill-negative text-pill-negative-ink space-y-2 rounded-xl p-4">
                <h3 className="font-bold">
                  {plan.errors.length} baris tidak diimpor, perlu diperbaiki
                </h3>
                <ul className="space-y-1 text-sm">
                  {plan.errors.map((e, i) => (
                    <li key={`${e.row}-${i}`}>
                      {e.name ? (
                        <>
                          <span className="font-semibold">{e.name}</span>{" "}
                          <span>(baris {e.row})</span>: {e.message}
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

            {/* Di mobile bar ini lengket di atas navigasi bawah (4rem); di desktop ikut kolom. */}
            <div className="border-line bg-ground sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] border-t pt-3 pb-3 lg:static lg:border-0 lg:p-0">
              <button
                type="submit"
                disabled={count === 0}
                className="bg-ink disabled:bg-field disabled:text-ink-soft inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-6 font-semibold text-white sm:w-auto"
              >
                <Upload aria-hidden className="size-4" />
                Impor {count} menu
              </button>
            </div>
          </>
        )}
      </section>
    </form>
  );
}
