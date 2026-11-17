import type { Metadata } from "next";
import { jakartaVariable } from "@/app/fonts-jakarta";
import { LAPAKPO_URL } from "@/components/attribution";
import { Audience } from "@/components/landing/audience";
import { FinalCta, SiteFooter } from "@/components/landing/closing";
import { Faq } from "@/components/landing/faq";
import { FeatureBands } from "@/components/landing/feature-bands";
import { Hero } from "@/components/landing/hero";
import { Pricing } from "@/components/landing/pricing";
import { StageSlider } from "@/components/landing/stage-slider";
import { Stats } from "@/components/landing/stats";
import "@/components/landing/landing.css";

export const metadata: Metadata = {
  metadataBase: new URL(LAPAKPO_URL),
  title: "Lapak PO · Pre-order rapi untuk UMKM homemade",
  description:
    "Satu link toko untuk semua PO. Pemesan memilih menu, pesanan masuk ke WhatsApp Anda, rekap produksi dan daftar antar dihitung otomatis. Gratis selama masa awal.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Lapak PO · Pre-order rapi untuk UMKM homemade",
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
      <main className="mx-auto flex w-full max-w-[84rem] flex-col gap-24 px-4 pt-4 lg:gap-32 lg:px-6 lg:pt-6">
        <Hero />
        <StageSlider />
        <Audience />
        <FeatureBands />
        <Stats />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <div className="mx-auto w-full max-w-[84rem] px-4 lg:px-6">
        <SiteFooter />
      </div>
    </div>
  );
}
