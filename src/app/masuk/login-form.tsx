"use client";

import { useActionState } from "react";
import { ChevronDown } from "lucide-react";
import { inputClass } from "@/components/owner/fields";
import { RequiredMark } from "@/components/required-mark";
import { primaryButton } from "@/components/owner/ui";
import { signIn, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, {} as LoginState);
  return (
    <details open={state.error ? true : undefined} className="group">
      <summary className="text-ink-soft hover:text-ink flex min-h-11 cursor-pointer list-none items-center justify-center gap-1.5 text-sm font-semibold [&::-webkit-details-marker]:hidden">
        Sudah punya akun dengan kata sandi?
        <ChevronDown
          aria-hidden
          className="size-4 transition-transform group-open:rotate-180"
        />
      </summary>
      <form action={action} className="mt-3 space-y-5">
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
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className={inputClass}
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
    </details>
  );
}
