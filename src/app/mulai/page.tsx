import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { Attribution } from "@/components/attribution";
import { Wordmark } from "@/components/owner/owner-shell";
import { requireOwner } from "@/lib/owner";
import { requestOrigin } from "@/lib/request-origin";
import { BasicsForm, ContactForm, Done } from "./steps";

export const metadata: Metadata = {
  title: "Siapkan toko · Lapak PO",
  robots: { index: false },
};

const STEPS = [
  {
    title: "Beri nama tokonya",
    lead: "Nama dan link ini yang dilihat pemesan. Bisa diganti kapan saja.",
  },
  {
    title: "Ke mana pemesan menghubungi kamu?",
    lead: "Pemesan mengirim ringkasan pesanan ke nomor ini, jadi nomornya perlu ada sebelum toko bisa dibuka.",
  },
  {
    title: "Tokomu siap",
    lead: "Tinggal tambah produk, lalu buka PO pertamamu.",
  },
] as const;

export default function OnboardingPage({ searchParams }: PageProps<"/mulai">) {
  return (
    <>
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <Suspense>
          <Wizard searchParams={searchParams} />
        </Suspense>
      </main>
      <Attribution />
    </>
  );
}

async function Wizard({
  searchParams,
}: {
  searchParams: PageProps<"/mulai">["searchParams"];
}) {
  const { store } = await requireOwner();
  if (!store) redirect("/masuk");
  const { langkah } = await searchParams;
  const step = langkah === "2" ? 2 : langkah === "3" ? 3 : 1;
  const { title, lead } = STEPS[step - 1];
  const origin = await requestOrigin();

  return (
    <div className="w-full max-w-sm">
      <section className="bg-sidebar text-sidebar-ink rounded-3xl px-6 pt-6 pb-7">
        <Wordmark />
        {step < 3 && (
          <p className="text-sidebar-soft mt-8 text-sm font-medium">
            Langkah {step} dari 2
          </p>
        )}
        <h1
          className={`${step < 3 ? "mt-1" : "mt-8"} text-2xl leading-tight font-bold tracking-[-0.01em]`}
        >
          {title}
        </h1>
        <p className="text-sidebar-soft mt-2 text-sm">{lead}</p>
      </section>
      <section className="bg-ground mt-3 rounded-3xl p-6">
        {step === 1 && (
          <BasicsForm
            initialName={store.name}
            initialSlug={store.slug}
            origin={origin}
          />
        )}
        {step === 2 && <ContactForm />}
        {step === 3 && <Done />}
      </section>
    </div>
  );
}
