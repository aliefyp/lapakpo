import type { Metadata } from "next";
import Link from "next/link";
import { jakartaVariable } from "@/app/fonts-jakarta";
import { Attribution } from "@/components/attribution";
import { PHOTO_CREDITS } from "@/components/landing/credits";

export const metadata: Metadata = {
  title: "Kredit foto · Lapak PO",
  description: "Sumber dan lisensi foto yang dipakai di beranda Lapak PO.",
  robots: { index: false },
};

/** Kredit foto beranda (lisensi CC mewajibkan atribusi); dipisah dari footer agar halaman tetap ringkas. */
export default function CreditsPage() {
  return (
    <div
      data-app="owner"
      className={`${jakartaVariable} bg-frame text-ink flex flex-1 flex-col`}
    >
      <main className="mx-auto w-full max-w-3xl px-4 py-12 lg:py-20">
        <Link
          href="/"
          className="text-ink-soft hover:text-ink inline-flex min-h-11 items-center text-sm font-semibold"
        >
          ← Kembali ke beranda
        </Link>
        <h1 className="mt-4 text-[clamp(2rem,5vw,3rem)] leading-tight font-extrabold tracking-[-0.03em]">
          Kredit foto
        </h1>
        <p className="mt-3 text-lg leading-relaxed">
          Foto produk di beranda berasal dari Wikimedia Commons, dan potret
          orang dari Unsplash. Semuanya dipakai sesuai lisensinya. Potret adalah
          model stok, bukan pengguna Lapak PO.
        </p>
        <ul className="mt-8 space-y-3">
          {PHOTO_CREDITS.map((credit) => (
            <li
              key={credit.page}
              className="bg-ground rounded-2xl px-5 py-4 text-base leading-relaxed"
            >
              <p className="font-bold">{credit.label}</p>
              <p>
                <a
                  href={credit.page}
                  target="_blank"
                  rel="noopener"
                  className="underline underline-offset-2"
                >
                  {credit.title}
                </a>{" "}
                oleh {credit.creator},{" "}
                <a
                  href={credit.licenceUrl}
                  target="_blank"
                  rel="noopener"
                  className="underline underline-offset-2"
                >
                  {credit.licence}
                </a>
                .
              </p>
            </li>
          ))}
        </ul>
      </main>
      <Attribution />
    </div>
  );
}
