/**
 * Satu bagian form owner: judul, satu kalimat penjelas, lalu kolom-kolomnya. Judul bagian satu
 * tingkat di atas label kolom (18 px semibold vs 16 px medium); bagian dipisah garis dan jarak lega,
 * sedangkan isi di dalam bagian rapat. Bagian pertama tidak diberi garis di atasnya.
 */
export function FormSection({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="border-line border-t pt-6 first-of-type:border-t-0 first-of-type:pt-0"
    >
      <h2 id={id} className="text-lg font-semibold">
        {title}
      </h2>
      {description && (
        <p className="text-ink-soft mt-1 text-sm">{description}</p>
      )}
      <div className="mt-4 space-y-5">{children}</div>
    </section>
  );
}
