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

/** Pertanyaan umum dengan jawaban yang langsung terlihat: tidak ada yang perlu diklik. */
export function Faq() {
  return (
    <section
      id="tanya-jawab"
      aria-labelledby="tanya-jawab-judul"
      className="scroll-mt-20"
    >
      <h2
        id="tanya-jawab-judul"
        className="max-w-[18ch] text-[clamp(1.75rem,3.6vw,3.25rem)] leading-[1.02] font-extrabold tracking-[-0.03em] text-balance"
      >
        Pertanyaan yang sering muncul
      </h2>
      <dl className="mt-8 grid gap-x-14 gap-y-8 md:grid-cols-2">
        {QUESTIONS.map(([question, answer], i) => (
          <Reveal key={question} delay={(i % 2) * 80} className="py-2">
            <dt className="text-lg leading-snug font-bold">{question}</dt>
            <dd className="mt-2 max-w-[52ch] text-base leading-relaxed">
              {answer}
            </dd>
          </Reveal>
        ))}
      </dl>
    </section>
  );
}
