import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Kebijakan Privasi · Lapak PO",
  description:
    "Data apa yang disimpan Lapak PO, untuk apa, dan siapa yang ikut memprosesnya.",
  alternates: { canonical: "/privasi" },
};

const SECTIONS = [
  {
    title: "Data pemilik toko",
    body: [
      "Saat kamu daftar dengan Google, kami menerima nama, alamat email, dan foto profil akun Google-mu. Kami juga menyimpan data toko yang kamu isi: nama toko, link, nomor WhatsApp, alamat ambil, info pembayaran, QRIS, logo, produk, dan PO.",
    ],
  },
  {
    title: "Data pemesan",
    body: [
      "Saat memesan lewat link toko, pemesan mengisi nama, nomor WhatsApp, cara terima, dan alamat bila diantar. Data ini tersimpan bersama pesanannya dan bisa dilihat pemilik toko yang bersangkutan.",
      "Pemilik toko bertanggung jawab memakai data pemesannya sebatas untuk mengurus pesanan.",
    ],
  },
  {
    title: "Untuk apa data dipakai",
    body: [
      "Data dipakai untuk menjalankan Lapak PO: menampilkan toko, mencatat pesanan, menghitung rekap, dan mengirim notifikasi pesanan baru bila kamu mengaktifkannya.",
    ],
  },
  {
    title: "Cookie dan pengukuran",
    body: [
      "Cookie dipakai untuk menjaga sesi masuk. Isi keranjang pemesan disimpan di browser pemesan.",
      "Bila kamu datang dari iklan atau situs lain, kami menyimpan asal kunjungan itu di cookie selama paling lama 30 hari dan mencatatnya saat kamu mendaftar. Kami juga memakai Vercel Web Analytics untuk statistik kunjungan.",
    ],
  },
  {
    title: "Pihak yang ikut memproses",
    body: [
      "Google untuk login, Supabase untuk database dan penyimpanan file, Vercel untuk hosting dan statistik kunjungan, serta layanan push bawaan browser untuk notifikasi. WhatsApp dipakai saat pemesan atau pemilik toko membuka percakapan di sana.",
    ],
  },
  {
    title: "Mengubah atau menghapus data",
    body: [
      "Data toko bisa diubah dari dashboard. Untuk meminta salinan atau penghapusan akun dan data, hubungi kami lewat kontak di bawah. Pemesan yang ingin mengubah atau menghapus datanya bisa menghubungi pemilik toko atau kami.",
    ],
  },
] as const;

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Kebijakan Privasi"
      updated="18 November 2026"
      intro="Halaman ini menjelaskan data yang disimpan Lapak PO, untuk apa data itu dipakai, dan siapa saja yang ikut memprosesnya."
      sections={SECTIONS}
    />
  );
}
