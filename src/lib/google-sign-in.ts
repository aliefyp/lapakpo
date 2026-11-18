import "server-only";
import { requestOrigin } from "@/lib/request-origin";
import { createSessionClient } from "@/lib/supabase/server";

/** URL tujuan untuk memulai login Google; kembali ke `/masuk` dengan pesan bila gagal. */
export async function googleSignInUrl(): Promise<string> {
  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await requestOrigin()}/auth/callback` },
  });
  return error || !data.url ? "/masuk?galat=google" : data.url;
}
