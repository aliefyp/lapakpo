import type { Metadata } from "next";
import { OwnerPage } from "@/components/owner/owner-page";
import { MenuImportForm } from "@/components/owner/menu-import-form";

export const metadata: Metadata = {
  title: "Impor menu · Lapak PO",
  robots: { index: false },
};

export default function MenuImportPage() {
  return (
    <OwnerPage title="Impor menu dari Excel" back="/dashboard/menu">
      <div className="space-y-6">
        <p className="text-ink-soft text-sm leading-relaxed">
          Isi template dengan daftar menu, lalu unggah di sini. Satu baris untuk
          satu menu. Untuk menu bervarian, buat satu baris per varian dengan
          nama menu yang sama. Foto menu ditambahkan manual setelah impor.
        </p>
        <a
          href="/dashboard/menu/impor/template"
          download
          className="inline-flex h-11 items-center rounded-full border border-[#e6e6e0] bg-white px-5 font-semibold"
        >
          Unduh template Excel
        </a>
        <MenuImportForm />
      </div>
    </OwnerPage>
  );
}
