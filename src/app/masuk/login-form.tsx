"use client";

import { useActionState } from "react";
import { inputClass } from "@/components/owner/fields";
import { PasswordInput } from "@/components/password-input";
import { RequiredMark } from "@/components/required-mark";
import { primaryButton } from "@/components/owner/ui";
import { signIn, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, {} as LoginState);
  return (
    <form action={action} className="space-y-5">
      <div>
        <label htmlFor="email" className="mb-1.5 block font-medium">
          Email
          <RequiredMark />
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.email}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block font-medium">
          Kata sandi
          <RequiredMark />
        </label>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="current-password"
          required
        />
      </div>
      {state.error && (
        <p
          role="alert"
          className="bg-pill-negative text-pill-negative-ink rounded-xl p-3 text-sm font-medium"
        >
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className={`${primaryButton} h-12 w-full text-base`}
      >
        {pending ? "Masuk…" : "Masuk"}
      </button>
    </form>
  );
}
