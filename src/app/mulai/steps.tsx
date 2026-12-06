"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Field, inputClass } from "@/components/owner/fields";
import { primaryButton, textAction } from "@/components/owner/ui";
import { slugify } from "@/lib/domain/store-setup";
import {
  saveBasics,
  saveContact,
  skipOnboarding,
  type StepState,
} from "./actions";

const none: StepState = {};

function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="bg-pill-negative text-pill-negative-ink rounded-xl p-3 text-sm font-medium"
    >
      {message}
    </p>
  );
}

/** Tombol lanjut dan Lewati. Lewati tidak memvalidasi isian dan langsung ke Dashboard. */
function StepButtons({ pending, next }: { pending: boolean; next: string }) {
  return (
    <div className="space-y-2 pt-1">
      <button
        type="submit"
        disabled={pending}
        className={`${primaryButton} h-12 w-full text-base`}
      >
        {pending ? "Menyimpan…" : next}
      </button>
      <button
        type="submit"
        formAction={skipOnboarding}
        formNoValidate
        disabled={pending}
        className={`${textAction} w-full justify-center`}
      >
        Lewati dulu, isi nanti
      </button>
    </div>
  );
}

export function BasicsForm({
  initialName,
  initialSlug,
  origin,
}: {
  initialName: string;
  initialSlug: string;
  origin: string;
}) {
  const [state, action, pending] = useActionState(saveBasics, none);
  const [name, setName] = useState(initialName);
  const [slug, setSlug] = useState(initialSlug);
  // Link yang masih acak (toko-xxxxx) mengikuti nama sampai owner mengubahnya sendiri.
  const [followName, setFollowName] = useState(
    /^toko-[a-z0-9]{5}$/.test(initialSlug),
  );
  const err = state.fields ?? {};

  return (
    <form action={action} noValidate className="space-y-5">
      <FormError message={state.error} />
      <Field label="Nama toko" required htmlFor="name" error={err.name}>
        <input
          id="name"
          name="name"
          value={name}
          maxLength={80}
          autoComplete="organization"
          onChange={(e) => {
            setName(e.target.value);
            if (followName) setSlug(slugify(e.target.value));
          }}
          className={inputClass}
          aria-invalid={!!err.name}
        />
      </Field>
      <Field
        label="Link toko"
        required
        htmlFor="slug"
        error={err.slug}
        hint={`${origin}/${slug || "…"}`}
      >
        <input
          id="slug"
          name="slug"
          value={slug}
          maxLength={40}
          autoCapitalize="none"
          onChange={(e) => {
            setFollowName(false);
            setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
          }}
          className={inputClass}
          aria-invalid={!!err.slug}
        />
      </Field>
      <StepButtons pending={pending} next="Lanjut" />
    </form>
  );
}

export function ContactForm() {
  const [state, action, pending] = useActionState(saveContact, none);
  const err = state.fields ?? {};
  return (
    <form action={action} noValidate className="space-y-5">
      <FormError message={state.error} />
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
          autoComplete="tel"
          className={inputClass}
          aria-invalid={!!err.wa}
        />
      </Field>
      <Field
        label="Alamat ambil (opsional)"
        htmlFor="pickup_address"
        hint="Ditampilkan ke pemesan yang memilih ambil sendiri."
      >
        <input
          id="pickup_address"
          name="pickup_address"
          autoComplete="street-address"
          className={inputClass}
        />
      </Field>
      <StepButtons pending={pending} next="Simpan dan selesai" />
    </form>
  );
}

export function Done() {
  return (
    <div className="space-y-2">
      <Link
        href="/dashboard/menu/baru"
        className={`${primaryButton} h-12 w-full text-base`}
      >
        Tambah produk pertama
      </Link>
      <Link href="/dashboard" className={`${textAction} w-full justify-center`}>
        Ke Dashboard
      </Link>
    </div>
  );
}
