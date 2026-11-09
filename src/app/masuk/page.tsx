import { Suspense } from "react";
import type { Metadata } from "next";
import { Attribution } from "@/components/attribution";
import { Wordmark } from "@/components/owner/owner-shell";
import { GoogleButton } from "./google-button";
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
            <Suspense>
              <GoogleError searchParams={searchParams} />
            </Suspense>
            <GoogleButton />
            <p className="text-ink-soft flex items-center gap-3 text-sm">
              <span aria-hidden className="bg-line h-px flex-1" />
              atau pakai email
              <span aria-hidden className="bg-line h-px flex-1" />
            </p>
            <LoginForm />
          </section>
        </div>
      </main>
      <Attribution />
    </>
  );
}

async function GoogleError({
  searchParams,
}: {
  searchParams: PageProps<"/masuk">["searchParams"];
}) {
  const { galat } = await searchParams;
  if (galat !== "google") return null;
  return (
    <p
      role="alert"
      className="bg-pill-negative text-pill-negative-ink rounded-xl p-3 text-sm font-medium"
    >
      Masuk dengan Google belum berhasil. Coba lagi, atau pakai email di bawah.
    </p>
  );
}
