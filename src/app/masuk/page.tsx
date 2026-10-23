import type { Metadata } from "next";
import { Attribution } from "@/components/attribution";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Masuk · Larisin",
  robots: { index: false },
};

export default function LoginPage() {
  return (
    <div className="bg-ground text-ink flex min-h-dvh flex-col">
      <section className="bg-banner text-banner-ink py-8">
        <div className="mx-auto max-w-sm px-4">
          <p className="text-3xl leading-none font-extrabold uppercase [font-stretch:75%]">
            Larisin
          </p>
          <h1 className="mt-3 text-lg font-semibold">
            Masuk untuk mengelola pesanan toko
          </h1>
        </div>
      </section>
      <main className="mx-auto w-full max-w-sm flex-1 px-4 pt-6">
        <LoginForm />
        <p className="text-ink-soft mt-6 text-sm">
          Belum punya akun? Larisin masih dalam uji coba terbatas. Hubungi tim
          bitbaki.com untuk didaftarkan.
        </p>
      </main>
      <Attribution />
    </div>
  );
}
