"use client";

import { useState, useTransition } from "react";
import {
  commitMenuImport,
  previewMenuImport,
  type PreviewResult,
} from "@/app/dashboard/menu/impor/actions";
import { formatRupiah } from "@/lib/domain/format";

/**
 * Impor menu: pilih berkas, lihat pratinjau (menu baru, yang dilewati, dan baris yang salah), lalu
 * konfirmasi. Tidak ada yang disimpan sebelum tombol impor ditekan.
 */
export function MenuImportForm() {
  const [result, setResult] = useState<PreviewResult | null>(null);
  const [pending, startTransition] = useTransition();

  const onPick = (file: File | undefined) => {
    setResult(null);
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
    <form action={commitMenuImport} className="space-y-6">
      <label className="block">
        <span className="block font-bold">Berkas Excel (.xlsx)</span>
        <input
          type="file"
          name="file"
          accept=".xlsx"
          required
          onChange={(e) => onPick(e.currentTarget.files?.[0])}
          className="mt-2 block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-[#1f2030] file:px-4 file:py-2 file:font-semibold file:text-white"
        />
      </label>

      {pending && <p className="text-ink-soft text-sm">Membaca berkas…</p>}

      {result && !result.ok && (
        <p
          role="alert"
          className="rounded-xl bg-[#ffe0dd] p-3 text-sm font-medium text-[#8a1c1e]"
        >
          {result.error}
        </p>
      )}

      {plan && (
        <div className="space-y-5">
          <section aria-labelledby="akan-diimpor">
            <h2 id="akan-diimpor" className="font-bold">
              {count > 0
                ? `${count} menu akan diimpor`
                : "Tidak ada menu yang bisa diimpor"}
            </h2>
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
                Kategori baru yang akan dibuat: {ready.newCategories.join(", ")}
                .
              </p>
            )}
          </section>

          {plan.skipped.length > 0 && (
            <section aria-labelledby="dilewati">
              <h2 id="dilewati" className="font-bold">
                {plan.skipped.length} menu dilewati (sudah ada di toko)
              </h2>
              <ul className="text-ink-soft mt-2 list-disc pl-5 text-sm">
                {plan.skipped.map((s) => (
                  <li key={s.name}>{s.name}</li>
                ))}
              </ul>
            </section>
          )}

          {plan.errors.length > 0 && (
            <section aria-labelledby="salah">
              <h2 id="salah" className="font-bold text-[#8a1c1e]">
                {plan.errors.length} baris salah, tidak diimpor
              </h2>
              <ul className="mt-2 space-y-1 text-sm">
                {plan.errors.map((e, i) => (
                  <li key={`${e.row}-${i}`}>
                    Baris {e.row}: {e.message}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <button
            type="submit"
            disabled={count === 0}
            className="h-12 rounded-full bg-[#1f2030] px-6 font-semibold text-white disabled:bg-[#c9c9c2]"
          >
            Impor {count} menu
          </button>
        </div>
      )}
    </form>
  );
}
