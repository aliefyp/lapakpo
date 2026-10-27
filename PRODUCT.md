# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (App Router, TypeScript) + Tailwind CSS, Supabase (Postgres, Auth, Storage), hosting di Vercel.
Dipilih user saat brainstorming. Spesifikasi lengkap: `docs/spec.md`, rencana: `docs/plan.md`.

## Users

- **Owner UMKM homemade F&B** (kue, katering rumahan, frozen food) yang menjual dengan sistem pre-order.
  Tingkat melek teknologi **campuran**: dari ibu rumah tangga yang hanya terbiasa WhatsApp dan Instagram
  sampai owner muda yang biasa memakai marketplace. Desain harus aman untuk yang paling pemula.
  Mengelola toko sepenuhnya dari HP, sering di sela kegiatan dapur.
- **Pemesan**: pelanggan owner yang datang dari link di bio Instagram atau chat WhatsApp, membuka di HP,
  tanpa akun, ingin memesan secepat mengetik chat.

## Product Purpose

Menggantikan pencatatan PO manual lewat chat. Pemesan memilih PO dan menu dari satu link (setiap PO punya satu tanggal kirim),
lalu ringkasan pesanan dikirim ke WhatsApp owner. Owner melihat rekap produksi dan daftar antar/ambil
per PO (satu PO dibuka dalam satu waktu) sehingga bisa menyiapkan semuanya.
Berhasil bila owner berhenti merekap pesanan dari chat secara manual.

## Positioning

Dibuat khusus untuk alur pre-order rumahan (PO per batch dengan satu tanggal kirim, kuota, batas tutup),
tetap berpusat pada WhatsApp alih-alih menggantikannya, dan gratis sebagai media promosi bitbaki.com.

## Operating Context

- Link toko dipasang di bio Instagram / status dan chat WhatsApp.
- Konfirmasi, ongkir, dan pembayaran dibicarakan di WhatsApp; aplikasi mencatat statusnya.
- Owner menyalin rekap produksi dan daftar antar ke WA untuk tim dapur atau kurir.
- Jaringan seluler yang kadang lemah; perangkat Android kelas menengah ke bawah umum dipakai.
- Seluruh antarmuka berbahasa Indonesia.

## Capabilities and Constraints

- Lihat `docs/spec.md`. Istilah tetap: **PO**, **tanggal kirim**, **kuota**, **batas tutup**,
  **ambil sendiri / diantar**, **rekap produksi**, **daftar antar**.
- Tidak ada pembayaran di aplikasi pada MVP; status bayar diubah manual oleh owner.
- Owner awal (1–3 UMKM) didaftarkan manual; belum ada pendaftaran mandiri.
- Setiap toko memilih logo dan satu dari beberapa tema preset; tema hanya berlaku di halaman pemesan.

## Brand Commitments

- Nama sementara: **Larisin**.
- Halaman pemesan menampilkan **identitas toko owner sebagai yang utama**. Larisin dan bitbaki.com hanya
  muncul sebagai atribusi kecil di footer dengan link ke bitbaki.com; atribusi ini wajib ada.

## Evidence on Hand

Belum ada data nyata (nama toko, menu, foto produk) dari UMKM pertama. Gunakan data demo yang jelas
ditandai demo. Jangan mengarang testimoni, jumlah pengguna, atau angka penjualan.

## Product Principles

1. **Secepat chat.** Memesan tidak boleh lebih repot daripada mengetik pesanan di WhatsApp.
2. **WhatsApp tetap rumahnya.** Aplikasi melengkapi percakapan owner–pemesan, bukan menggantikannya.
3. **Owner yang memutuskan.** Aturan ketat (kuota, batas tutup) untuk pemesan; owner selalu bisa mengecualikan.
4. **Aman untuk yang paling pemula.** Satu tugas per layar, istilah sehari-hari, tidak ada jalan buntu.
5. **Toko owner di depan.** Larisin tidak bersaing perhatian dengan merek toko.

## Accessibility & Inclusion

Teks dan target sentuh yang mudah dibaca dan ditekan di HP oleh pengguna yang kurang terbiasa
dengan aplikasi; halaman ringan untuk jaringan lemah. Target WCAG 2.1 AA.
