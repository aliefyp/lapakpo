"use client";

import { startTransition, useActionState, useState } from "react";
import { Check } from "lucide-react";
import type { StoreState } from "@/app/dashboard/toko/actions";
import { THEMES } from "@/lib/themes";
import { Field, inputClass, sectionTitle } from "./fields";
import { ownerPicker, Saving } from "./ui";
import { useResultToast } from "./use-result-toast";
import { PhotoInput } from "./photo-input";
import { QrisField } from "./qris-field";
import { LocationPicker } from "@/components/location-picker";
import type { Point } from "@/lib/domain/location";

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
    pickup_point: Point | null;
    timezone: string;
    theme_key: string;
    logo_path: string | null;
    payment_info: string;
    payment_qris_path: string | null;
    payment_qris_payload: string | null;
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
  useResultToast(state, "Pengaturan tersimpan.");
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
          className="bg-pill-negative text-pill-negative-ink rounded-xl p-3 text-sm font-medium"
        >
          {state.error}
        </p>
      )}

      <section className="space-y-5">
        <Field label="Nama toko" required htmlFor="name" error={err.name}>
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
          required
          htmlFor="slug"
          error={err.slug}
          hint={`${origin}/${slug || "…"}. Mengganti link membuat link lama tidak berlaku.`}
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
          required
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
        <LocationPicker
          prefix="pickup"
          initial={initial.pickup_point}
          label="Titik lokasi toko (opsional)"
          hint={
            initial.pickup_maps_url && !initial.pickup_point
              ? "Sekarang pemesan masih memakai link Google Maps lama. Tandai titik supaya lebih tepat."
              : "Pemesan yang ambil sendiri bisa langsung membuka rute ke titik ini."
          }
          classes={ownerPicker}
        />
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

      <section aria-labelledby="bayar" className="space-y-5">
        <div>
          <h2 id="bayar" className={sectionTitle}>
            Pembayaran
          </h2>
          <p className="text-ink-soft mt-1 text-sm">
            Ditampilkan ke pemesan sesudah checkout, supaya bisa langsung
            membayar tanpa menunggu balasan chat.
          </p>
        </div>
        <Field
          label="Info pembayaran"
          htmlFor="payment_info"
          hint="Mis. rekening, e-wallet, dan aturan DP. Satu baris per cara bayar."
        >
          <textarea
            id="payment_info"
            name="payment_info"
            rows={4}
            maxLength={1000}
            defaultValue={initial.payment_info}
            placeholder={
              "BCA 1234567890 a.n. Mamayu\nGoPay 0812 3456 7890\nDP 50% untuk pesanan di atas Rp 200.000"
            }
            className={`${inputClass} h-auto py-3`}
          />
        </Field>
        <QrisField
          storeId={storeId}
          initialPath={initial.payment_qris_path}
          initialPayload={initial.payment_qris_payload}
          publicBase={publicBase}
        />
      </section>

      <fieldset>
        <legend className={`${sectionTitle} mb-1`}>Tema halaman toko</legend>
        <p className="text-ink-soft mb-3 text-sm">
          Setiap tema punya gaya sendiri: huruf, bentuk kartu, tombol, dan tata
          letak menu. Hanya mengubah tampilan yang dilihat pemesan.
        </p>
        <div className="grid grid-cols-2 gap-3">
          {THEMES.map((t) => {
            const selected = theme === t.key;
            return (
              <label
                key={t.key}
                className={`has-focus-visible:outline-accent bg-ground relative cursor-pointer overflow-hidden rounded-xl border-2 has-focus-visible:outline-2 ${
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
                  className="bg-ground text-ink block p-2.5"
                >
                  <span className="t-banner block px-3 py-2.5">
                    <span className="t-display block text-xl">PO Kue</span>
                  </span>
                  <span className="mt-2.5 flex items-center justify-between gap-2 px-0.5">
                    <span className="t-price text-base">Rp 85.000</span>
                    <span className="t-btn px-2.5 py-1 text-xs">Tambah</span>
                  </span>
                </span>
                <span className="border-line block border-t px-3 py-2">
                  <span className="flex items-center justify-between text-sm font-semibold">
                    {t.label}
                    {selected && <Check aria-hidden className="size-4" />}
                  </span>
                  <span className="text-ink-soft mt-0.5 block text-[0.8125rem] leading-snug">
                    {t.description}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="border-line bg-frame sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] -mx-4 border-t px-4 py-3 lg:bottom-0 lg:-mx-8 lg:px-8">
        <button
          type="submit"
          disabled={pending}
          className="bg-accent text-accent-ink hover:bg-accent/90 flex h-12 w-full items-center justify-center rounded-full font-semibold transition-colors disabled:opacity-70"
        >
          {pending ? <Saving /> : "Simpan pengaturan"}
        </button>
      </div>
    </form>
  );
}
