import type { Metadata } from "next";
import { jakartaVariable } from "@/app/fonts-jakarta";
import { LAPAKPO_URL } from "@/components/attribution";
import { FinalCta, SiteFooter } from "@/components/landing/closing";
import { Faq } from "@/components/landing/faq";
import { Features } from "@/components/landing/features";
import { SiteHeader } from "@/components/landing/header";
import { Hero } from "@/components/landing/hero";
import { Manifesto } from "@/components/landing/manifesto";
import { Pricing } from "@/components/landing/pricing";
import { Story } from "@/components/landing/story";
import { UseCases } from "@/components/landing/use-cases";
import "@/components/landing/landing.css";

export const metadata: Metadata = {
  metadataBase: new URL(LAPAKPO_URL),
  title: "Lapak PO · Pre-order rapi untuk UMKM",
  description:
    "Satu link toko untuk PO makanan, baju, jastip, atau apa pun yang Anda jual. Pesanan masuk ke WhatsApp, rekap dan daftar antar dihitung otomatis. Gratis selama masa awal.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Lapak PO · Pre-order rapi untuk UMKM",
    description:
      "Satu link toko untuk semua PO, tetap berpusat di WhatsApp. Gratis selama masa awal.",
    url: "/",
    siteName: "Lapak PO",
    locale: "id_ID",
    type: "website",
  },
};

/** Beranda pemasaran: halaman statis, tanpa membaca sesi. Pendaftaran lewat /masuk. */
export default function Home() {
  return (
    <div
      data-app="owner"
      className={`${jakartaVariable} bg-frame text-ink flex flex-1 flex-col`}
    >
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-[84rem] flex-col gap-24 px-4 lg:gap-32 lg:px-6">
        <Hero />
        <Manifesto />
        <Story />
        <UseCases />
        <Features />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  );
}
