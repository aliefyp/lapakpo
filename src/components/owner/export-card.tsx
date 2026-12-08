import { Download, Lock } from "lucide-react";
import { Pill, card, secondaryButton } from "@/components/owner/ui";

/**
 * Kartu unduh Excel untuk pembukuan (Laporan per periode, atau satu PO). Tata letaknya mengikuti
 * lebar wadah: tombol di samping teks bila cukup lebar, di bawahnya di kolom sempit. Toko Gratis
 * melihat kartunya tanpa tombol unduh.
 */
export function ExportCard({
  href,
  description,
  locked = false,
}: {
  href: string;
  description: React.ReactNode;
  locked?: boolean;
}) {
  return (
    <section aria-labelledby="ekspor-judul" className={`${card} @container`}>
      <div className="flex flex-col gap-3 p-4 @xl:flex-row @xl:items-center @xl:p-5">
        <div className="min-w-0 flex-1">
          <h2
            id="ekspor-judul"
            className="flex flex-wrap items-center gap-2 text-base font-semibold"
          >
            Unduh Excel untuk pembukuan <Pill tone="warning">PRO</Pill>
          </h2>
          <p className="text-ink-soft mt-0.5 text-sm">{description}</p>
        </div>
        {locked ? (
          <p className="text-ink-soft inline-flex items-center gap-1.5 text-sm font-medium">
            <Lock aria-hidden className="size-4" />
            Tersedia di paket PRO
          </p>
        ) : (
          <a
            href={href}
            download
            className={`${secondaryButton} w-full @xl:w-auto`}
          >
            <Download aria-hidden className="size-4" />
            Unduh Excel
          </a>
        )}
      </div>
    </section>
  );
}
