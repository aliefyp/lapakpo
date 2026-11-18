import { after, NextResponse, type NextRequest } from "next/server";
import { googleSignInUrl } from "@/lib/google-sign-in";
import { isInAppBrowser } from "@/lib/domain/in-app-browser";
import { requestOrigin } from "@/lib/request-origin";
import { ctaPlace, trackSafely } from "@/lib/signup-tracking";

/**
 * Tujuan semua tombol daftar: langsung ke Google, tanpa singgah di halaman masuk. Browser di dalam
 * aplikasi ditolak Google, jadi diarahkan ke `/masuk` yang menjelaskan cara membukanya di luar.
 * Tombolnya memakai `<a>`, bukan `<Link>`, supaya prefetch tidak memulai login.
 */
export async function GET(request: NextRequest) {
  const inApp = isInAppBrowser(request.headers.get("user-agent"));
  const place = ctaPlace(request.nextUrl.searchParams.get("dari"));
  after(() =>
    trackSafely("signup_cta", { dari: place, inApp }, request.headers),
  );

  const target = inApp ? "/masuk" : await googleSignInUrl();
  return NextResponse.redirect(new URL(target, await requestOrigin()), 303);
}
