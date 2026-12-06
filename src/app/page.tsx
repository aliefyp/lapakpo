import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { jakartaVariable } from "@/app/fonts-jakarta";
import { BITBAKI_URL, LAPAKPO_URL } from "@/components/attribution";
import { FAQ } from "@/components/landing/faq-data";
import { FinalCta, SiteFooter } from "@/components/landing/closing";
import { Faq } from "@/components/landing/faq";
import { Features } from "@/components/landing/features";
import { FirstTouchCapture } from "@/components/landing/first-touch";
import { SiteHeader } from "@/components/landing/header";
import { Hero } from "@/components/landing/hero";
import { Manifesto } from "@/components/landing/manifesto";
import { Payoff } from "@/components/landing/payoff";
import { Pricing } from "@/components/landing/pricing";
import { SmoothScroll } from "@/components/landing/smooth-scroll";
import { Story } from "@/components/landing/story";
import { UseCases } from "@/components/landing/use-cases";
import "@/components/landing/landing.css";

const DESCRIPTION =
  "Satu link toko untuk PO makanan, baju, jastip, atau apa pun yang kamu jual. Pesanan tercatat rapi, rekap dan daftar antar dihitung otomatis. Gratis selama masa awal.";

export const metadata: Metadata = {
  metadataBase: new URL(LAPAKPO_URL),
  title: "Lapak PO · Pre-order rapi untuk UMKM",
  description: DESCRIPTION,
  keywords: [
    "pre order",
    "PO",
    "UMKM",
    "rekap pesanan",
    "link toko",
    "jastip",
    "pesanan WhatsApp",
  ],
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Lapak PO · Pre-order rapi untuk UMKM",
    description:
      "Satu link toko untuk semua PO. Pesanan tercatat rapi, rekap otomatis. Gratis selama masa awal.",
    url: "/",
    siteName: "Lapak PO",
    locale: "id_ID",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Lapak PO · Pre-order rapi untuk UMKM",
    description:
      "Satu link toko untuk semua PO. Pesanan tercatat rapi, rekap otomatis.",
  },
};

/** Data terstruktur: aplikasi, organisasi pembuat, dan FAQ (sama dengan yang tampil di halaman). */
const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "Lapak PO",
      url: LAPAKPO_URL,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      inLanguage: "id",
      description: DESCRIPTION,
      offers: { "@type": "Offer", price: "0", priceCurrency: "IDR" },
      publisher: {
        "@type": "Organization",
        name: "bitbaki.com",
        url: BITBAKI_URL,
      },
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQ.map(([question, answer]) => ({
        "@type": "Question",
        name: question,
        acceptedAnswer: { "@type": "Answer", text: answer },
      })),
    },
  ],
};

/** Beranda pemasaran: halaman statis, tanpa membaca sesi. Pendaftaran lewat /daftar. */
export default function Home() {
  return (
    <div
      id="top"
      data-app="owner"
      className={`${jakartaVariable} bg-frame text-ink flex flex-1 flex-col`}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(JSON_LD).replace(/</g, "\\u003c"),
        }}
      />
      <SiteHeader />
      <main
        id="konten"
        className="mx-auto flex w-full max-w-[84rem] scroll-mt-16 flex-col gap-32 px-4 lg:gap-52 lg:px-6"
      >
        <Hero />
        <Payoff />
        <Manifesto />
        <Story />
        <UseCases />
        <Features />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <SiteFooter />
      <FirstTouchCapture />
      <SmoothScroll />
      <Analytics />
    </div>
  );
}
