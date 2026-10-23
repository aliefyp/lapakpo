"use client";

import { startTransition, useActionState, useState } from "react";
import { Check } from "lucide-react";
import type { StoreState } from "@/app/dashboard/toko/actions";
import { THEMES } from "@/lib/themes";
import { Field, inputClass, sectionTitle } from "./fields";
import { PhotoInput } from "./photo-input";

type Props = {
  action: (prev: StoreState, form: FormData) => Promise<StoreState>;
  storeId: string;
  publicBase: string;
  origin: string;
  initial: {
    name: string;
    slug: string;
    wa: string;
    description: string;
    pickup_address: string;
    pickup_maps_url: string;
    timezone: string;
    theme_key: string;
    logo_path: string | null;
  };
};

const TIMEZONES = [
  ["Asia/Jakarta", "WIB (Jawa, Sumatra, Kalimantan Barat & Tengah)"],
  [
    "Asia/Makassar",
    "WITA (Bali, NTB, NTT, Sulawesi, Kalimantan Timur & Selatan)",
  ],
  ["Asia/Jayapura", "WIT (Maluku, Papua)"],
] as const;

export function StoreForm({
  action,
  storeId,
  publicBase,
  origin,
  initial,
}: Props) {
  const [state, formAction, pending] = useActionState(action, {} as StoreState);
  const [theme, setTheme] = useState(initial.theme_key);
  const [slug, setSlug] = useState(initial.slug);
  const err = state.fields ?? {};

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        startTransition(() => formAction(form));
      }}
      noValidate
      className="space-y-8"
    >
      {state.error && (
        <p
          role="alert"
          className="border-danger text-danger rounded-md border-2 p-3 font-semibold"
        >
          {state.error}
        </p>
      )}

      <section className="space-y-5">
        <Field label="Nama toko" htmlFor="name" error={err.name}>
          <input
            id="name"
            name="name"
            defaultValue={initial.name}
            maxLength={80}
            className={inputClass}
          />
        </Field>
        <Field label="Keterangan singkat (opsional)" htmlFor="description">
          <input
            id="description"
            name="description"
            defaultValue={initial.description}
            className={inputClass}
          />
        </Field>
        <Field
          label="Link toko"
          htmlFor="slug"
          error={err.slug}
          hint={`${origin}/${slug || "…"} · Mengganti link membuat link lama tidak berlaku.`}
        >
          <input
            id="slug"
            name="slug"
            value={slug}
            onChange={(e) =>
              setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))
            }
            maxLength={40}
            autoCapitalize="none"
            className={inputClass}
          />
        </Field>
        <Field
          label="Nomor WhatsApp toko"
          htmlFor="wa"
          error={err.wa}
          hint="Pesanan dari pemesan dikirim ke nomor ini."
        >
          <input
            id="wa"
            name="wa"
            type="tel"
            inputMode="tel"
            defaultValue={initial.wa}
            className={inputClass}
          />
        </Field>
        <PhotoInput
          name="logo_path"
          storeId={storeId}
          initialPath={initial.logo_path}
          publicBase={publicBase}
          label="Logo (opsional)"
          prefix="logo"
        />
      </section>

      <section aria-labelledby="ambil" className="space-y-5">
        <h2 id="ambil" className={sectionTitle}>
          Pengambilan & waktu
        </h2>
        <Field
          label="Alamat ambil"
          htmlFor="pickup_address"
          hint="Ditampilkan ke pemesan yang memilih ambil sendiri."
        >
          <input
            id="pickup_address"
            name="pickup_address"
            defaultValue={initial.pickup_address}
            className={inputClass}
          />
        </Field>
        <Field label="Link Google Maps (opsional)" htmlFor="pickup_maps_url">
          <input
            id="pickup_maps_url"
            name="pickup_maps_url"
            type="url"
            defaultValue={initial.pickup_maps_url}
            className={inputClass}
          />
        </Field>
        <Field
          label="Zona waktu"
          htmlFor="timezone"
          hint="Dipakai untuk batas tutup PO dan tanggal kirim."
        >
          <select
            id="timezone"
            name="timezone"
            defaultValue={initial.timezone}
            className={inputClass}
          >
            {TIMEZONES.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
      </section>

      <fieldset>
        <legend className={`${sectionTitle} mb-1`}>Tema halaman toko</legend>
        <p className="text-ink-soft mb-3 text-sm">
          Hanya mengubah tampilan yang dilihat pemesan.
        </p>
        <div className="grid grid-cols-2 gap-3">
          {THEMES.map((t) => {
            const selected = theme === t.key;
            return (
              <label
                key={t.key}
                className={`has-focus-visible:outline-accent relative cursor-pointer overflow-hidden rounded-md border-2 has-focus-visible:outline-2 ${
                  selected ? "border-ink" : "border-line"
                }`}
              >
                <input
                  type="radio"
                  name="theme_key"
                  value={t.key}
                  checked={selected}
                  onChange={() => setTheme(t.key)}
                  className="sr-only"
                />
                {/* Pratinjau memakai token tema itu sendiri. */}
                <span
                  data-theme={t.key}
                  aria-hidden
                  className="bg-ground block"
                >
                  <span className="bg-banner text-banner-ink block px-3 py-2 text-lg leading-none font-extrabold uppercase [font-stretch:75%]">
                    PO Kue
                  </span>
                  <span className="flex items-center justify-between px-3 py-2">
                    <span className="text-ink text-sm font-extrabold [font-stretch:75%] tabular-nums">
                      Rp 85.000
                    </span>
                    <span className="bg-accent text-accent-ink rounded-sm px-2 py-0.5 text-xs font-bold">
                      Pesan
                    </span>
                  </span>
                </span>
                <span className="border-line flex items-center justify-between border-t px-3 py-2 text-sm font-semibold">
                  {t.label}
                  {selected && <Check aria-hidden className="size-4" />}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="border-line bg-ground sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] -mx-4 border-t px-4 py-3">
        {state.saved && !pending && (
          <p role="status" className="text-ink mb-2 text-sm font-semibold">
            Pengaturan tersimpan.
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="bg-accent text-accent-ink flex h-12 w-full items-center justify-center rounded-md text-lg font-bold disabled:opacity-70"
        >
          {pending ? "Menyimpan…" : "Simpan pengaturan"}
        </button>
      </div>
    </form>
  );
}
