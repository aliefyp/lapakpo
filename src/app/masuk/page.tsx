import { Suspense } from "react";
import { headers } from "next/headers";
import type { Metadata } from "next";
import Link from "next/link";
import { Attribution } from "@/components/attribution";
import { Wordmark } from "@/components/owner/owner-shell";
import { isInAppBrowser } from "@/lib/domain/in-app-browser";
import { requestOrigin } from "@/lib/request-origin";
import { GoogleButton } from "./google-button";
import { InAppNotice } from "./in-app-notice";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Masuk · Lapak PO",
  robots: { index: false },
};

/** Satu pintu untuk masuk dan mendaftar, dengan tampilan dashboard: panel navy dan kartu putih. */
export default function LoginPage({ searchParams }: PageProps<"/masuk">) {
  return (
    <>
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm">
          <section className="bg-sidebar text-sidebar-ink rounded-3xl px-6 pt-6 pb-7">
            <Wordmark />
            <h1 className="mt-8 text-2xl leading-tight font-bold tracking-[-0.01em]">
              Masuk atau daftar untuk mengelola pesanan toko
            </h1>
            <p className="text-sidebar-soft mt-2 text-sm">
              Belum punya akun? Cukup lanjut dengan Google, tokonya kami
              siapkan.
            </p>
          </section>
          <section className="bg-ground mt-3 space-y-5 rounded-3xl p-6">
            <Suspense fallback={<GoogleButton />}>
              <SignUpOptions searchParams={searchParams} />
            </Suspense>
            <p className="text-ink-soft text-center text-sm leading-relaxed">
              Dengan lanjut, kamu setuju dengan{" "}
              <Link href="/ketentuan" className="underline underline-offset-2">
                Ketentuan Layanan
              </Link>{" "}
              dan{" "}
              <Link href="/privasi" className="underline underline-offset-2">
                Kebijakan Privasi
              </Link>
              .
            </p>
            <LoginForm />
          </section>
        </div>
      </main>
      <Attribution />
    </>
  );
}

/** Tombol Google, atau petunjuk membuka browser luar bila Google akan menolak login di sini. */
async function SignUpOptions({
  searchParams,
}: {
  searchParams: PageProps<"/masuk">["searchParams"];
}) {
  const [{ galat }, requestHeaders, origin] = await Promise.all([
    searchParams,
    headers(),
    requestOrigin(),
  ]);
  if (isInAppBrowser(requestHeaders.get("user-agent")))
    return <InAppNotice url={`${origin}/daftar`} />;
  return (
    <>
      {galat === "google" && (
        <p
          role="alert"
          className="bg-pill-negative text-pill-negative-ink rounded-xl p-3 text-sm font-medium"
        >
          Masuk dengan Google belum berhasil. Coba lagi sebentar lagi.
        </p>
      )}
      <GoogleButton />
    </>
  );
}
