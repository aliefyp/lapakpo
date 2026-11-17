import { Plus } from "lucide-react";
import { Reveal } from "./reveal";

const QUESTIONS = [
  [
    "Apakah pemesan harus membuat akun?",
    "Tidak. Pemesan membuka link toko di HP, memilih menu, mengisi nama dan nomor WhatsApp, lalu pesanannya dikirim ke WhatsApp Anda.",
  ],
  [
    "Apakah pembayaran terjadi di aplikasi?",
    "Belum. Konfirmasi, ongkir, dan pembayaran tetap Anda bicarakan di WhatsApp. Aplikasi mencatat status bayarnya, dan toko bisa menampilkan info transfer atau QRIS.",
  ],
  [
    "Bisa dikelola dari HP?",
    "Bisa. Dashboard dirancang untuk HP dan bisa dipasang di layar utama seperti aplikasi.",
  ],
  [
    "Apa yang terjadi bila kuota habis?",
    "Menu itu tidak bisa dipesan lagi lewat link toko. Anda tetap bisa mencatat pesanan manual bila perlu.",
  ],
  [
    "Bisa membuka beberapa PO sekaligus?",
    "Saat ini satu PO dibuka dalam satu waktu. Beberapa PO bersamaan sedang direncanakan.",
  ],
  [
    "Apakah harus bayar?",
    "Gratis selama masa awal. Bila nanti ada paket berbayar, akan diumumkan lebih dulu.",
  ],
  [
    "Siapa yang membuat Lapak PO?",
    "Lapak PO dibuat oleh bitbaki.com untuk UMKM homemade yang menjual lewat pre-order.",
  ],
] as const;

/** Tanya jawab: ubin terisi, satu terbuka dalam satu waktu (`<details name>`), tanpa skrip. */
export function Faq() {
  return (
    <section
      id="tanya-jawab"
      aria-labelledby="tanya-jawab-judul"
      className="grid scroll-mt-6 gap-6 lg:grid-cols-12 lg:gap-10"
    >
      <h2
        id="tanya-jawab-judul"
        className="text-[clamp(1.75rem,3.6vw,3.25rem)] leading-[1.02] font-extrabold tracking-[-0.03em] lg:sticky lg:top-24 lg:col-span-4 lg:self-start"
      >
        Pertanyaan yang sering muncul
      </h2>
      <ul className="space-y-2 lg:col-span-8">
        {QUESTIONS.map(([question, answer], i) => (
          <Reveal as="li" delay={i * 40} key={question}>
            <details
              name="tanya-jawab"
              className="group bg-ground open:bg-brand open:text-brand-ink rounded-3xl transition-colors"
            >
              <summary className="flex min-h-[4.5rem] cursor-pointer list-none items-center justify-between gap-4 px-6 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                {question}
                <Plus
                  aria-hidden
                  className="size-5 shrink-0 transition-transform duration-200 group-open:rotate-45"
                />
              </summary>
              <p className="max-w-[52ch] px-6 pb-6 text-base leading-relaxed lg:text-base">
                {answer}
              </p>
            </details>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
