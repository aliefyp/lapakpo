import Link from "next/link";
import { archivoLazyScope } from "@/app/fonts-lazy";
import { Attribution } from "@/components/attribution";

export default function NotFound() {
  return (
    <div className={archivoLazyScope}>
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4">
        <h1 className="text-3xl font-extrabold [font-stretch:75%]">
          Halaman tidak ditemukan
        </h1>
        <p className="text-ink-soft mt-2">
          Link toko atau PO ini mungkin salah ketik atau sudah tidak berlaku.
          Coba buka lagi link dari bio Instagram atau chat penjualnya.
        </p>
        <Link href="/" className="text-accent mt-6 font-semibold underline">
          Ke beranda Lapak PO
        </Link>
      </main>
      <Attribution />
    </div>
  );
}
