"use client";

import { useActionState } from "react";
import type { PasswordState } from "@/app/dashboard/toko/actions";
import { Field, inputClass, sectionTitle } from "./fields";
import { Saving } from "./ui";
import { useResultToast } from "./use-result-toast";

export function PasswordForm({
  action,
}: {
  action: (prev: PasswordState, form: FormData) => Promise<PasswordState>;
}) {
  const [state, formAction, pending] = useActionState(
    action,
    {} as PasswordState,
  );
  useResultToast(state, "Kata sandi diganti.");
  return (
    <form
      action={formAction}
      className="border-line mt-10 space-y-5 border-t pt-8"
    >
      <h2 className={sectionTitle}>Ganti kata sandi</h2>
      <Field
        label="Kata sandi baru"
        required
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
      <Field label="Ulangi kata sandi baru" required htmlFor="confirm_password">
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
      <button
        type="submit"
        disabled={pending}
        className="border-control bg-ground hover:bg-field inline-flex h-12 items-center rounded-full border px-5 font-semibold transition-colors disabled:opacity-70"
      >
        {pending ? <Saving /> : "Ganti kata sandi"}
      </button>
    </form>
  );
}
