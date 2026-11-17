# Landing (`/`)

Halaman pemasaran satu halaman untuk calon owner. Statis (tanpa membaca sesi), jadi ikut prerender;
pengunjung yang sudah masuk tetap lewat `/masuk`. Kode: `src/app/page.tsx` dan
`src/components/landing/`.

## Arah desain

- Referensi: landing "TaskTide" (panel lembut, chip mengambang, blok statistik bertepi gelombang),
  diterjemahkan ke palet platform (navy `#1f2030`, lime `#d4ef6a`, petak pastel) dan Plus Jakarta Sans.
- **Motif tunggal: kanopi lapak.** Tepi bergelombang (`scallop.tsx`) dipakai di hero, ubin statistik,
  foto, dan ajakan penutup; chip bundar adalah motif yang sama pada skala kecil.
- Dikerjakan dengan skill `design-taste-frontend` (arah `one-motif`). Hero bawaan skill (folder
  bertab gelap) diganti mengikuti referensi; ajakan penutup tidak memakai kolom email karena
  pendaftaran lewat Google.
- Bagian yang bisa dimainkan: slider "cara kerja", saklar fitur, dan pilihan paket.

## Isi dan batasannya

- Tidak ada testimoni atau angka pengguna/penjualan. Ubin "1 / 0 / Rp0" adalah fakta produk.
- Bagian harga hanya pratinjau tanpa angka rupiah: "gratis selama masa awal", Pro "direncanakan"
  (lihat `docs/monetisasi.md`). Ubah kalimatnya bila keputusan harga berubah.
- Potongan tampilan produk di slider dibuat dengan HTML dan berlabel "Contoh tampilan".
- Foto makanan dari Wikimedia Commons (CC BY-SA 4.0 dan CC0), disimpan di `public/landing/`;
  kreditnya tampil di footer dan dicatat di `docs/landing-credits.json`. Ganti dengan foto UMKM
  sendiri bila sudah ada; hapus kreditnya bersama fotonya.

## Pemeriksaan

`tests/e2e/landing.spec.ts`. Inspeksi visual (1440, 768, 390 px) memakai `inspect.mjs` dari skill;
hasil akhir: 0 FAIL. Dua peringatan yang sengaja dibiarkan: tidak ada video (halaman dijaga ringan
untuk jaringan lemah) dan margin kanan yang terukur lebih besar karena teks rata kiri di dalam ubin
berwarna (panel dan seksi sendiri simetris).
