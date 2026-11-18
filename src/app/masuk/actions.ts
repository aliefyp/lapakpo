"use server";

import { redirect } from "next/navigation";
import { googleSignInUrl } from "@/lib/google-sign-in";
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
    return {
      error:
        "Email atau kata sandi belum cocok. Belum punya akun? Daftar lewat tombol Google di atas.",
      email,
    };
  redirect("/dashboard");
}

export async function signOut() {
  const supabase = await createSessionClient();
  await supabase.auth.signOut();
  redirect("/masuk");
}

/** Mengirim pengguna ke Google; baru atau lama sama saja, akun dibuat saat pertama kali masuk. */
export async function signInWithGoogle() {
  redirect(await googleSignInUrl());
}
