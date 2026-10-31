"use server";

import { redirect } from "next/navigation";
import { requestOrigin } from "@/lib/request-origin";
import { createSessionClient } from "@/lib/supabase/server";

export type LoginState = { error?: string; email?: string };

export async function signIn(
  _prev: LoginState,
  form: FormData,
): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Isi email dan kata sandi.", email };

  const supabase = await createSessionClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error)
    return { error: "Email atau kata sandi belum cocok. Coba lagi.", email };
  redirect("/dashboard");
}

export async function signOut() {
  const supabase = await createSessionClient();
  await supabase.auth.signOut();
  redirect("/masuk");
}

/** Mengirim pengguna ke Google; baru atau lama sama saja, akun dibuat saat pertama kali masuk. */
export async function signInWithGoogle() {
  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await requestOrigin()}/auth/callback` },
  });
  if (error || !data.url) redirect("/masuk?galat=google");
  redirect(data.url);
}
