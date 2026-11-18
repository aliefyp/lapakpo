import { FAQ } from "./faq-data";
import { Reveal } from "./reveal";

/**
 * Tanya jawab berbentuk percakapan: pertanyaan di kanan (gelembung gelap), jawaban di kiri dengan
 * avatar. Gelembung muncul bergantian saat digulir; semuanya terbaca tanpa klik.
 */
export function Faq() {
  return (
    <section
      id="tanya-jawab"
      aria-labelledby="tanya-jawab-judul"
      className="grid scroll-mt-20 gap-10 lg:grid-cols-12 lg:gap-14"
    >
      <div className="lg:sticky lg:top-24 lg:col-span-5 lg:self-start">
        <h2
          id="tanya-jawab-judul"
          className="text-[clamp(1.75rem,3.6vw,3.25rem)] leading-[1.02] font-extrabold tracking-[-0.03em] text-balance"
        >
          Pertanyaan umum, dijawab seperti chat
        </h2>
        <p className="mt-4 max-w-[34ch] text-lg leading-relaxed">
          Yang mungkin kamu tanyakan.
        </p>
      </div>
      <ol className="space-y-6 lg:col-span-7">
        {FAQ.map(([question, answer]) => (
          <li key={question} className="space-y-3">
            <Reveal className="flex justify-end">
              <p className="bg-sidebar text-sidebar-ink max-w-[85%] rounded-2xl rounded-br-sm px-5 py-3 text-base font-semibold transition-transform duration-300 motion-safe:hover:-translate-x-1">
                {question}
              </p>
            </Reveal>
            <Reveal delay={150} className="flex items-end gap-3">
              <span
                aria-hidden
                className="bg-brand text-brand-ink grid size-9 shrink-0 place-items-center rounded-full text-[0.8125rem] font-extrabold"
              >
                LP
              </span>
              <div className="bg-ground max-w-[90%] rounded-2xl rounded-bl-sm px-5 py-4 transition-transform duration-300 motion-safe:hover:translate-x-1">
                <p className="text-ink-soft text-[0.8125rem] font-semibold">
                  Lapak PO
                </p>
                <p className="mt-1 text-base leading-relaxed">{answer}</p>
              </div>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}
