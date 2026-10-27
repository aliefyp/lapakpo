import type { Metadata } from "next";
import { Attribution } from "@/components/attribution";
import { Wordmark } from "@/components/owner/owner-shell";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Masuk · Larisin",
  robots: { index: false },
};

/** Pintu masuk owner, dengan tampilan yang sama seperti dashboard: panel navy dan kartu putih. */
export default function LoginPage() {
  return (
    <>
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm">
          <section className="bg-sidebar text-sidebar-ink rounded-3xl px-6 pt-6 pb-7">
            <Wordmark />
            <h1 className="mt-8 text-2xl leading-tight font-bold tracking-[-0.01em]">
              Masuk untuk mengelola pesanan toko
            </h1>
            <p className="text-sidebar-soft mt-2 text-sm">
              Pakai email dan kata sandi yang diberikan tim bitbaki.com.
            </p>
          </section>
          <section className="bg-ground mt-3 rounded-3xl p-6">
            <LoginForm />
          </section>
          <p className="text-ink-soft mt-5 px-2 text-sm">
            Belum punya akun? Larisin masih dalam uji coba terbatas. Hubungi tim
            bitbaki.com untuk didaftarkan.
          </p>
        </div>
      </main>
      <Attribution />
    </>
  );
}
