import type { LucideIcon } from "lucide-react";

/**
 * Empty state halaman pemesan: panel tema toko, ikon, judul, satu kalimat, dan satu langkah
 * berikutnya. Padanan EmptyState di dashboard owner, tetapi memakai kelas tema (t-*).
 */
export function StoreEmpty({
  icon: Icon,
  title,
  children,
  action,
  id,
  className = "",
}: {
  icon: LucideIcon;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  /** Id judul untuk aria-labelledby. */
  id?: string;
  className?: string;
}) {
  const headingId = id ?? `kosong-${title.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <section
      aria-labelledby={headingId}
      className={`t-panel mx-4 flex flex-col items-start gap-3 p-5 sm:p-6 ${className}`}
    >
      <span className="t-btn-line grid size-12 place-items-center">
        <Icon aria-hidden className="size-6" strokeWidth={1.75} />
      </span>
      <div>
        <h2 id={headingId} className="t-heading text-2xl">
          {title}
        </h2>
        {children && (
          <p className="text-ink-soft mt-1.5 max-w-[48ch]">{children}</p>
        )}
      </div>
      {action}
    </section>
  );
}
