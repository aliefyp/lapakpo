import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SignupLink } from "@/components/landing/signup-link";
import { Menu } from "@/components/store/menu";
import { PoBanner } from "@/components/store/po-banner";
import { StoreSkeleton } from "@/components/store/skeleton";
import { StoreShell } from "@/components/store/store-shell";
import { DEMO_ITEMS, DEMO_PO_ID, DEMO_STORE, demoPreOrder } from "./data";

export const metadata: Metadata = {
  title: "Contoh toko · Lapak PO",
  description:
    "Coba halaman pesan yang dilihat pemesanmu. Semua isinya contoh.",
};

/** Contoh halaman pemesan memakai komponen toko sungguhan, tanpa database dan tanpa pesanan. */
export default function DemoStorePage() {
  return (
    <Suspense fallback={<StoreSkeleton />}>
      <DemoStore />
    </Suspense>
  );
}

async function DemoStore() {
  await connection();
  const po = demoPreOrder();

  return (
    <StoreShell store={DEMO_STORE} showChat={false}>
      <p className="bg-field mx-4 mb-3 rounded-2xl px-4 py-3 text-sm">
        <strong className="font-semibold">Ini toko contoh.</strong> Begini
        tampilan yang dilihat pemesanmu. Pilih produk lalu lanjut untuk melihat
        rekapnya. Pesanan di sini tidak diproses.
      </p>
      <PoBanner store={DEMO_STORE} po={po} showAskOwner={false} />
      <section aria-label="Produk" className="flex flex-1 flex-col pt-2">
        <Menu
          poId={DEMO_PO_ID}
          items={DEMO_ITEMS}
          open
          checkoutHref="/contoh/pesan"
          store={{
            name: DEMO_STORE.name,
            wa_number: DEMO_STORE.wa_number,
          }}
          poTitle={po.title}
          deliveryDate={po.delivery_date}
        />
      </section>
      <section
        id="bikin-toko"
        aria-labelledby="bikin-toko-judul"
        className="t-panel mx-4 my-6 scroll-mt-4 p-5"
      >
        <h2 id="bikin-toko-judul" className="t-heading text-2xl">
          Mau toko seperti ini?
        </h2>
        <SignupLink
          from="contoh"
          className="t-btn mt-4 inline-flex min-h-12 items-center gap-2 px-5 py-2"
        >
          Daftar gratis dengan Google
          <ArrowRight aria-hidden className="size-5" />
        </SignupLink>
        <Link
          href="/"
          className="text-ink-soft mt-2 flex min-h-11 items-center text-sm font-semibold underline underline-offset-2"
        >
          Kembali ke beranda
        </Link>
      </section>
    </StoreShell>
  );
}
