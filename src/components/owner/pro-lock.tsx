import { Lock } from "lucide-react";
import { Pill, card } from "@/components/owner/ui";

/** Pengganti bagian yang hanya ada di paket Pro, untuk toko Gratis. */
export function ProLock({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className={`${card} flex flex-col items-start gap-2 p-5 sm:p-6`}
    >
      <span className="bg-field text-ink-soft grid size-10 place-items-center rounded-xl">
        <Lock aria-hidden className="size-5" />
      </span>
      <h2 className="mt-1 flex flex-wrap items-center gap-2 text-base font-semibold">
        {title} <Pill tone="warning">PRO</Pill>
      </h2>
      <p className="text-ink-soft max-w-prose text-sm">{children}</p>
    </section>
  );
}
