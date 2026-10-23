"use client";

import { useActionState } from "react";
import type { PasswordState } from "@/app/dashboard/toko/actions";
import { Field, inputClass, sectionTitle } from "./fields";

export function PasswordForm({
  action,
}: {
  action: (prev: PasswordState, form: FormData) => Promise<PasswordState>;
}) {
  const [state, formAction, pending] = useActionState(
    action,
    {} as PasswordState,
  );
  return (
    <form
      action={formAction}
      className="border-line mt-10 space-y-5 border-t pt-8"
    >
      <h2 className={sectionTitle}>Ganti kata sandi</h2>
      <Field
        label="Kata sandi baru"
        htmlFor="new_password"
        hint="Minimal 8 karakter."
      >
        <input
          id="new_password"
          name="password"
          type="password"
          autoComplete="new-password"
          className={inputClass}
        />
      </Field>
      <Field label="Ulangi kata sandi baru" htmlFor="confirm_password">
        <input
          id="confirm_password"
          name="confirm"
          type="password"
          autoComplete="new-password"
          className={inputClass}
        />
      </Field>
      {state.error && (
        <p className="text-danger font-semibold">{state.error}</p>
      )}
      {state.saved && (
        <p role="status" className="font-semibold">
          Kata sandi diganti.
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="border-accent text-accent inline-flex h-12 items-center rounded-md border-2 px-5 font-bold disabled:opacity-70"
      >
        {pending ? "Menyimpan…" : "Ganti kata sandi"}
      </button>
    </form>
  );
}
