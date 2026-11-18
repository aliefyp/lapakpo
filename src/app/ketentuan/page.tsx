import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Ketentuan Layanan · Lapak PO",
  description: "Aturan dasar memakai Lapak PO untuk pemilik toko dan pemesan.",
  alternates: { canonical: "/ketentuan" },
};

const SECTIONS = [
  {
    title: "Layanan",
    body: [
      "Lapak PO membantu penjual membuka pre-order lewat satu link, mencatat pesanan, dan menyusun rekap. Lapak PO bukan pihak dalam jual beli antara pemilik toko dan pemesan.",
    ],
  },
  {
    title: "Harga",
    body: [
      "Lapak PO gratis selama masa awal. Kalau nanti ada paket berbayar, kamu akan diberi tahu lebih dulu, sebelum paket itu berlaku.",
    ],
  },
  {
    title: "Tanggung jawab pemilik toko",
    body: [
      "Kamu bertanggung jawab atas akunmu, kebenaran info toko dan produk, serta pemenuhan pesanan. Produk yang dijual harus legal, dan Lapak PO tidak boleh dipakai untuk menipu atau mengganggu orang lain.",
    ],
  },
  {
    title: "Pembayaran",
    body: [
      "Lapak PO tidak memproses pembayaran. Konfirmasi, ongkir, pembayaran, dan pengembalian dana diatur langsung antara pemilik toko dan pemesan.",
    ],
  },
  {
    title: "Ketersediaan layanan",
    body: [
      "Kami berusaha menjaga layanan tetap berjalan, tetapi tidak menjamin bebas gangguan. Simpan salinan rekap yang penting. Akun yang melanggar ketentuan ini bisa dibatasi atau ditutup.",
    ],
  },
  {
    title: "Perubahan",
    body: [
      "Ketentuan ini bisa berubah seiring perkembangan layanan. Perubahan penting akan kami beri tahu lebih dulu.",
    ],
  },
] as const;

export default function TermsPage() {
  return (
    <LegalPage
      title="Ketentuan Layanan"
      updated="18 November 2026"
      intro="Dengan memakai Lapak PO, kamu setuju dengan ketentuan berikut."
      sections={SECTIONS}
    />
  );
}
