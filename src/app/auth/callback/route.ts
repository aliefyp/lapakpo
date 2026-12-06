import { NextResponse, type NextRequest } from "next/server";
import { FIRST_TOUCH_COOKIE, parseFirstTouch } from "@/lib/domain/first-touch";
import { draftStoreName } from "@/lib/domain/store-setup";
import { requestOrigin } from "@/lib/request-origin";
import { recordSignup } from "@/lib/signup-tracking";
import { createSessionClient } from "@/lib/supabase/server";

function safeDecode(value: string): string | undefined {
  try {
    return decodeURIComponent(value);
  } catch {
    return undefined;
  }
}

/**
 * Tujuan balik dari Google: menukar kode menjadi sesi, memastikan pengguna punya toko (draf bila
 * baru), lalu mengarahkan ke onboarding bila belum pernah diselesaikan atau dilewati.
 */
export async function GET(request: NextRequest) {
  const origin = await requestOrigin();
  const fail = () => NextResponse.redirect(`${origin}/masuk?galat=google`);

  const code = request.nextUrl.searchParams.get("code");
  if (!code) return fail();

  const supabase = await createSessionClient();
  const { data: session, error } =
    await supabase.auth.exchangeCodeForSession(code);
  if (error || !session.user) return fail();

  const meta = session.user.user_metadata;
  const { data: storeId, error: storeError } = await supabase.rpc(
    "ensure_store",
    { p_name: draftStoreName(meta?.full_name ?? meta?.name) },
  );
  if (storeError || !storeId) {
    console.error("[auth] ensure_store gagal:", storeError);
    return fail();
  }

  const { data: store } = await supabase
    .from("stores")
    .select("onboarded_at")
    .eq("id", storeId)
    .single();
  if (store?.onboarded_at) return NextResponse.redirect(`${origin}/dashboard`);

  const firstTouch = request.cookies.get(FIRST_TOUCH_COOKIE)?.value;
  await recordSignup(
    storeId,
    parseFirstTouch(firstTouch ? safeDecode(firstTouch) : undefined),
    request.headers,
  );
  const response = NextResponse.redirect(`${origin}/mulai`);
  response.cookies.delete(FIRST_TOUCH_COOKIE);
  return response;
}
