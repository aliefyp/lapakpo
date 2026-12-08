"use client";

import Link from "next/link";
import { startTransition, useActionState } from "react";
import type { CustomerState } from "@/app/dashboard/pelanggan/actions";
import { Field, inputClass } from "./fields";
import { ownerPicker, Saving } from "./ui";
import { LocationPicker } from "@/components/location-picker";
import type { Point } from "@/lib/domain/location";
import { useResultToast } from "./use-result-toast";

type Props = {
  action: (prev: CustomerState, form: FormData) => Promise<CustomerState>;
  /** Nomor sudah diformat untuk tampilan; identitas pelanggan, tidak bisa diubah. */
  waDisplay: string;
  initial: {
    name: string;
    address: string;
    address_note: string;
    address_point: Point | null;
    notes: string;
  };
  /** Titik toko: pusat awal peta. */
  storePoint?: Point | null;
};

/** Data pelanggan yang bisa diperbaiki owner. Pesanan lama tidak ikut berubah. */
export function CustomerForm({
  action,
  waDisplay,
  initial,
  storePoint,
}: Props) {
  const [state, formAction, pending] = useActionState(
    action,
    {} as CustomerState,
  );
  useResultToast(state);
  const err = state.fields ?? {};

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        startTransition(() => formAction(form));
      }}
      noValidate
      className="space-y-5"
    >
      {state.error && (
        <p
          role="alert"
          className="bg-pill-negative text-pill-negative-ink rounded-xl p-3 text-sm font-medium"
        >
          {state.error}
        </p>
      )}
      <Field label="Nama" required htmlFor="name" error={err.name}>
        <input
          id="name"
          name="name"
          defaultValue={initial.name}
          maxLength={80}
          autoComplete="off"
          className={inputClass}
        />
      </Field>
      <Field
        label="Nomor WhatsApp"
        htmlFor="wa"
        hint="Nomor tidak bisa diubah. Pelanggan yang berganti nomor dicatat sebagai pelanggan baru."
      >
        <input
          id="wa"
          value={waDisplay}
          readOnly
          className={`${inputClass} text-ink-soft`}
        />
      </Field>
      <Field
        label="Alamat (opsional)"
        htmlFor="address"
        hint="Terisi otomatis dari pesanan diantar pertama. Ubah di sini bila pindah rumah."
      >
        <textarea
          id="address"
          name="address"
          rows={2}
          maxLength={500}
          defaultValue={initial.address}
          className={`${inputClass} h-auto py-3`}
        />
      </Field>
      <Field label="Patokan (opsional)" htmlFor="address_note">
        <input
          id="address_note"
          name="address_note"
          maxLength={200}
          defaultValue={initial.address_note}
          className={inputClass}
        />
      </Field>
      <LocationPicker
        prefix="address"
        initial={initial.address_point}
        center={storePoint}
        label="Titik lokasi (opsional)"
        classes={ownerPicker}
      />
      <Field
        label="Catatan owner (opsional)"
        htmlFor="notes"
        hint="Hanya Anda yang melihatnya. Mis. alergi kacang, biasa ambil sore."
      >
        <textarea
          id="notes"
          name="notes"
          rows={3}
          maxLength={500}
          defaultValue={initial.notes}
          className={`${inputClass} h-auto py-3`}
        />
      </Field>

      <div className="border-line bg-frame sticky bottom-0 -mx-4 flex gap-2 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:-mx-8 lg:px-8">
        <Link
          href="/dashboard/pelanggan"
          className="border-control bg-ground hover:bg-field inline-flex h-12 items-center justify-center rounded-full border px-5 font-semibold transition-colors"
        >
          Batal
        </Link>
        <button
          type="submit"
          disabled={pending}
          className="bg-accent text-accent-ink hover:bg-accent/90 flex h-12 flex-1 items-center justify-center rounded-full font-semibold transition-colors disabled:opacity-70"
        >
          {pending ? <Saving /> : "Simpan perubahan"}
        </button>
      </div>
    </form>
  );
}
