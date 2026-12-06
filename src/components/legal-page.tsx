import Link from "next/link";
import { jakartaVariable } from "@/app/fonts-jakarta";
import { Attribution, BITBAKI_URL } from "@/components/attribution";

export type LegalSection = { title: string; body: readonly string[] };

/** Kerangka halaman Privasi dan Ketentuan: satu kolom baca, senada dengan halaman kredit. */
export function LegalPage({
  title,
  intro,
  updated,
  sections,
}: {
  title: string;
  intro: string;
  updated: string;
  sections: readonly LegalSection[];
}) {
  return (
    <div
      data-app="owner"
      className={`${jakartaVariable} bg-frame text-ink flex flex-1 flex-col`}
    >
      <main className="mx-auto w-full max-w-2xl px-4 py-12 lg:py-20">
        <Link
          href="/"
          className="text-ink-soft hover:text-ink inline-flex min-h-11 items-center text-sm font-semibold"
        >
          ← Kembali ke beranda
        </Link>
        <h1 className="mt-4 text-[clamp(2rem,5vw,3rem)] leading-tight font-extrabold tracking-[-0.03em]">
          {title}
        </h1>
        <p className="text-ink-soft mt-2 text-sm">
          Terakhir diperbarui {updated}
        </p>
        <p className="mt-6 text-lg leading-relaxed">{intro}</p>
        {sections.map((section) => (
          <section key={section.title} className="mt-10">
            <h2 className="text-xl font-extrabold tracking-[-0.01em]">
              {section.title}
            </h2>
            {section.body.map((paragraph) => (
              <p key={paragraph} className="mt-3 text-base leading-relaxed">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
        <section className="mt-10">
          <h2 className="text-xl font-extrabold tracking-[-0.01em]">
            Siapa yang menjalankan, dan cara menghubungi
          </h2>
          <p className="mt-3 text-base leading-relaxed">
            Lapak PO dibuat dan dijalankan oleh bitbaki.com. Untuk pertanyaan
            atau permintaan soal data, hubungi kami lewat{" "}
            <a
              href={BITBAKI_URL}
              target="_blank"
              rel="noopener"
              className="underline underline-offset-2"
            >
              bitbaki.com
            </a>
            .
          </p>
        </section>
      </main>
      <Attribution />
    </div>
  );
}
