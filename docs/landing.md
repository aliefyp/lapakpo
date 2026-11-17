# Landing (`/`)

Halaman pemasaran satu halaman untuk calon owner. Statis (tanpa membaca sesi), jadi ikut prerender;
pengunjung yang sudah masuk tetap lewat `/masuk`. Kode: `src/app/page.tsx` dan
`src/components/landing/`.

## Posisi dan isi

- **Tidak hanya makanan.** Pesannya: apa pun yang dijual lewat PO (makanan dan kue, baju, jastip,
  kerajinan). Bagian "Apa pun yang dijual lewat PO" menyebut fitur yang dipakai tiap jenis jualan.
- Landing memakai kata "produk"; aplikasi sendiri masih memakai "menu" dan "porsi" (lihat backlog:
  bahasa yang lebih umum di luar F&B). Contoh tampilan di landing sengaja memakai "kuota" dan "×"
  agar tidak bentrok.
- Tidak ada testimoni atau angka pengguna/penjualan. Potongan UI berlabel "Contoh tampilan".
- Harga hanya pratinjau tanpa angka rupiah: "gratis selama masa awal", Pro "direncanakan" (lihat
  `docs/monetisasi.md`). Ubah kalimatnya bila keputusan harga berubah.

## Prinsip interaksi

Informasi tidak boleh tersembunyi di balik klik. Yang ada: cerita yang mengikuti scroll, kalimat
yang menyala saat digulir, kotak fitur dengan animasi mikro, serta harga dan FAQ yang selalu
terbuka. Semua gerak dimatikan oleh `prefers-reduced-motion` dan keadaan dasarnya tetap terbaca
penuh tanpa skrip. Gerak berbasis scroll (`animation-timeline`) hanya tambahan di browser yang
mendukung.

## Susunan

1. **Header** menempel: wordmark ber-tinta (kontras), pintasan, Masuk, Daftar gratis.
2. **Hero:** judul naik per kata, chip jenis jualan mengambang dan bergeser berbeda saat digulir,
   ponsel contoh muncul dari bawah, tepi bergelombang kanopi lapak (satu-satunya pemakaian motif).
3. **Manifesto:** satu pernyataan yang menyala kata demi kata (`manifesto.tsx`).
4. **Cara kerja:** panel kanan menempel, empat langkah di kiri berganti saat melewati tengah layar
   (`story.tsx`); di HP tiap langkah membawa potongan tampilannya sendiri.
5. **Cocok untuk:** empat baris jenis jualan, foto mengecil pelan saat masuk layar.
6. **Fitur:** tujuh kotak dengan animasi mikro (kuota habis, PO tutup, notifikasi, rekap, varian,
   status bayar, pesanan manual) di `features.tsx` dan `landing.css`.
7. **Harga:** Gratis dan Pro berdampingan. 8. **FAQ:** jawaban terlihat langsung. 9. **Penutup** dan
   **footer** biasa dengan atribusi bitbaki.com.

## Referensi desain

Referensi user (landing "TaskTide": panel lembut, chip mengambang) dipakai sebagai arah, bukan untuk
ditiru. Referensi tambahan: Linear (pernyataan yang menyala bertahap, produk besar di layar
pertama), Framer (produk langsung di hero), Lemon Squeezy (blok warna datar yang tegas), dan pola
Framer/Webflow marketplace untuk sticky scrolling (panel menempel dengan konten bergulir).

## Foto

Dari Wikimedia Commons (CC BY-SA 4.0, CC BY 2.0, CC0), di `public/landing/`; kredit tampil di
footer dan dicatat di `docs/landing-credits.json`. Ganti dengan foto UMKM sendiri bila sudah ada;
hapus kreditnya bersama fotonya.

## Pemeriksaan

`tests/e2e/landing.spec.ts`. Inspeksi visual (1440, 768, 390 px) memakai `inspect.mjs` dari skill
`design-taste-frontend`: 0 FAIL. Peringatan yang dibiarkan: tidak ada video (halaman dijaga ringan
untuk jaringan lemah), warna petak peach (`--tile-1`) yang memang token platform, dan margin kanan
yang terukur lebih besar karena teks rata kiri di dalam ubin berwarna.
