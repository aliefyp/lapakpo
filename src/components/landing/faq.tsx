import { Reveal } from "./reveal";

const QUESTIONS = [
  [
    "Apakah pemesan harus membuat akun?",
    "Tidak. Pemesan membuka link toko di HP, memilih produk, mengisi nama dan nomor WhatsApp, lalu pesanannya dikirim ke WhatsApp Anda.",
  ],
  [
    "Apakah pembayaran terjadi di aplikasi?",
    "Belum. Konfirmasi, ongkir, dan pembayaran tetap Anda bicarakan di WhatsApp. Aplikasi mencatat status bayarnya, dan toko bisa menampilkan info transfer atau QRIS.",
  ],
  [
    "Apa yang terjadi bila kuota habis?",
    "Produk itu tidak bisa dipesan lagi lewat link toko. Anda tetap bisa mencatat pesanan manual bila perlu.",
  ],
  [
    "Bisa dikelola dari HP?",
    "Bisa. Dashboard dirancang untuk HP dan bisa dipasang di layar utama seperti aplikasi.",
  ],
  [
    "Bisa membuka beberapa PO sekaligus?",
    "Saat ini satu PO dibuka dalam satu waktu. Beberapa PO bersamaan sedang direncanakan.",
  ],
  [
    "Apakah harus bayar?",
    "Gratis selama masa awal. Bila nanti ada paket berbayar, akan diumumkan lebih dulu.",
  ],
] as const;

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
          Enam hal yang paling sering ditanyakan calon pengguna.
        </p>
      </div>
      <ol className="space-y-6 lg:col-span-7">
        {QUESTIONS.map(([question, answer]) => (
          <li key={question} className="space-y-3">
            <Reveal className="flex justify-end">
              <p className="bg-sidebar text-sidebar-ink max-w-[85%] rounded-2xl rounded-br-sm px-5 py-3 text-base font-semibold">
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
              <div className="bg-ground max-w-[90%] rounded-2xl rounded-bl-sm px-5 py-4">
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
