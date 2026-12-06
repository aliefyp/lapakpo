import { jakartaVariable } from "@/app/fonts-jakarta";
import { LapakPoMark, LapakPoWordmark } from "@/components/brand-mark";
import { PoPreview } from "@/components/coming-soon/po-preview";

/** Halaman depan: Lapak PO segera hadir. Satu section: judul, satu kalimat, dan lembar PO contoh. */
export default function ComingSoon() {
  return (
    <div
      className={`${jakartaVariable} bg-frame text-ink flex min-h-dvh flex-col`}
    >
      {/* Animasi masuk halaman coming soon; dimatikan untuk pengguna reduced motion. Di-inline di
          halaman ini supaya tidak bergantung pada CSS global. */}
      <style>{`
        @keyframes cs-rise {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: none; }
        }
        .cs-rise { animation: cs-rise 0.7s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
        @media (prefers-reduced-motion: reduce) {
          .cs-rise { animation: none; }
        }
      `}</style>
      <main className="grid flex-1 md:grid-cols-2">
        <section
          aria-labelledby="segera-hadir"
          className="flex flex-col px-6 pt-8 pb-12 md:px-12 md:pt-10"
        >
          <div className="flex items-center gap-2.5">
            <LapakPoMark className="size-7 text-[#1f2030]" />
            <LapakPoWordmark className="h-5 text-[#1f2030]" />
          </div>
          <div className="my-auto py-16">
            <h1
              id="segera-hadir"
              className="cs-rise text-[clamp(2.75rem,5.6vw,5rem)] leading-[1.02] font-extrabold tracking-tight text-balance"
            >
              Pre-order rapi,{" "}
              <span className="inline-block rounded-md bg-[#d4ef6a] px-2 leading-[1.1]">
                segera hadir.
              </span>
            </h1>
            <p
              className="cs-rise text-ink-soft mt-5 max-w-[44ch] text-base leading-relaxed md:text-lg"
              style={{ animationDelay: "120ms" }}
            >
              Pesanan masuk dari satu link toko, dan rekapnya tersusun otomatis.
            </p>
          </div>
        </section>

        {/* my-auto (bukan justify-center): bila kartu lebih tinggi dari wadahnya, ia meluber ke bawah
            dan tetap bisa di-scroll, tidak terpotong di atas. */}
        <div className="flex flex-col items-center bg-[#1f2030] px-6 py-14 md:px-12">
          <PoPreview className="cs-rise my-auto" />
        </div>
      </main>
    </div>
  );
}
