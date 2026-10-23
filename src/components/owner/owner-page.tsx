import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Attribution } from "@/components/attribution";

/** Kerangka halaman owner: tombol kembali (opsional), judul pita, isi, footer atribusi. */
export function OwnerPage({
  title,
  back,
  action,
  children,
}: {
  title: string;
  back?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-ground text-ink flex min-h-dvh flex-col">
      <main className="mx-auto w-full max-w-lg flex-1 px-4 pt-3 pb-8">
        {back && (
          <Link
            href={back}
            className="text-ink-soft -ml-2 inline-flex h-10 items-center gap-1.5 rounded-md px-2 font-semibold"
          >
            <ArrowLeft aria-hidden className="size-4" />
            Kembali
          </Link>
        )}
        <div className="mt-2 mb-6 flex items-end gap-3">
          <h1 className="min-w-0 flex-1 text-3xl leading-none font-extrabold uppercase [font-stretch:75%]">
            {title}
          </h1>
          {action}
        </div>
        {children}
      </main>
      <Attribution />
    </div>
  );
}

export const addButton =
  "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-md bg-accent px-4 font-bold text-accent-ink";
