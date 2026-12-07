import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Attribution } from "@/components/attribution";
import { primaryButton, textAction } from "@/components/owner/ui";

/**
 * Halaman owner di dalam lembar dashboard: tombol kembali (opsional), judul, isi, footer
 * atribusi. Daftar memakai lebar penuh lembar; form tetap satu kolom yang nyaman dibaca.
 */
export function OwnerPage({
  title,
  description,
  back,
  action,
  wide = false,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  back?: string;
  action?: React.ReactNode;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <main
        className={`w-full flex-1 px-4 pt-5 pb-8 lg:px-8 lg:pt-8 ${wide ? "max-w-5xl" : "max-w-xl"}`}
      >
        {back && (
          <Link href={back} className={`${textAction} -ml-3`}>
            <ArrowLeft aria-hidden className="size-4" />
            Kembali
          </Link>
        )}
        <div
          className={`mb-6 flex flex-wrap items-start gap-3 ${back ? "mt-2" : "mt-1"}`}
        >
          {/* Basis 16rem: di layar sempit tombol aksi turun ke baris sendiri, bukan memeras judul. */}
          <div className="min-w-0 flex-[1_1_16rem]">
            <h1 className="text-2xl leading-tight font-bold tracking-[-0.01em]">
              {title}
            </h1>
            {description && (
              <p className="text-ink-soft mt-1 max-w-[65ch] text-sm">
                {description}
              </p>
            )}
          </div>
          {action}
        </div>
        {children}
      </main>
      <Attribution />
    </div>
  );
}

export const addButton = primaryButton;
