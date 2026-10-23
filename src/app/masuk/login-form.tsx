"use client";

import { useActionState } from "react";
import { signIn, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, {} as LoginState);
  return (
    <form action={action} className="space-y-5">
      <div>
        <label htmlFor="email" className="mb-1.5 block font-semibold">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.email}
          className="border-line bg-ground focus:border-accent block h-12 w-full rounded-md border-2 px-3 focus:outline-none"
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block font-semibold">
          Kata sandi
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="border-line bg-ground focus:border-accent block h-12 w-full rounded-md border-2 px-3 focus:outline-none"
        />
      </div>
      {state.error && (
        <p role="alert" className="text-danger font-medium">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="bg-accent text-accent-ink flex h-12 w-full items-center justify-center rounded-md text-lg font-bold disabled:opacity-70"
      >
        {pending ? "Masuk…" : "Masuk"}
      </button>
    </form>
  );
}
