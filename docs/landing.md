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
2. **Hero** di atas kanvas polos (tanpa panel berwarna): judul dengan blok lime pada "tanpa rekap
   chat.", paragraf besar dengan garis lime pada frasa kunci, ajakan, deretan wajah penjual, dan
   chip jenis jualan yang mengambang serta bergeser berbeda saat digulir, dan bentuk geometris
   datar di pinggir (lingkaran, setengah lingkaran, cincin, bunga, kilau; `shapes.tsx`).
3. **Manifesto:** satu pernyataan yang menyala kata demi kata (`manifesto.tsx`).
4. **Alur lengkap, tujuh langkah** (`story.tsx`): buat PO, bagikan link, pemesan memilih produk,
   pesanan sampai ke WhatsApp, pesanan tercatat dan kuota berkurang, konfirmasi dan tandai lunas,
   rekap. Panel kanan menempel dan berganti saat langkahnya melewati tengah layar; di HP tiap
   langkah membawa potongan tampilannya sendiri.
5. **Apa pun yang dijual lewat PO:** empat kartu potret tinggi (naik-turun berselang), tiap kartu
   membawa satu foto produk bundar dan keterangan satu kalimat; sengaja tanpa daftar fitur.
6. **Nilai jual** (`features.tsx`), ditulis sebagai manfaat bagi penjual, bukan nama fitur: tak ada
   lagi jual lebih dari yang sanggup dibuat; tahu persis berapa yang harus dibuat; pesanan baru
   langsung berbunyi di HP; lihat siapa yang sudah bayar; satu produk banyak ukuran dan warna;
   pesanan dari chat tinggal pilih produk (form, bukan format teks); PO berikutnya siap dalam
   hitungan menit. Tiap kotak punya animasi mikro sendiri.
7. **Harga:** Gratis dan Pro berdampingan. 8. **FAQ berbentuk chat:** pertanyaan di kanan, jawaban
   dengan avatar di kiri, muncul bergantian saat digulir. 9. **Penutup** dengan kolase potret (pil, lingkaran, lengkung) dan bentuk geometris,
   lalu **footer** biasa dengan atribusi bitbaki.com.

## Referensi desain

Referensi user (landing "TaskTide": panel lembut, chip mengambang) dipakai sebagai arah, bukan untuk
ditiru. Referensi tambahan: Linear (pernyataan yang menyala bertahap, produk besar di layar
pertama), Framer (produk langsung di hero), Lemon Squeezy (blok warna datar yang tegas), dan pola
Framer/Webflow marketplace untuk sticky scrolling (panel menempel dengan konten bergulir).

## Foto

- **Produk** (dimsum, kue lapis, kaos, camilan Tokyo, gerabah): Wikimedia Commons (CC BY-SA 4.0,
  CC BY 2.0, CC0), di `public/landing/`.
- **Potret orang** (`potret-1..4.jpg`): Unsplash (Unsplash License), potret studio berlatar dinding
  geometris warna-warni, dipilih agar searah referensi desain dari user (potret cerah pada kartu
  berwarna dengan bentuk geometris). Dipakai di deretan avatar hero, kartu jenis penjual, dan
  kolase di CTA. Mereka model stok, bukan pengguna Lapak PO, dan teks di dekatnya tidak
  mengklaim demikian. Wajahnya tidak khas Indonesia; ganti dengan foto pengguna sendiri (dengan
  izin) atau gambar buatan AI bila ingin lebih lokal. Nama berkas dan posisi potong ada di
  `src/components/landing/people.tsx`.

Kredit tidak ditampilkan di footer; tautan kecil "Kredit foto" mengarah ke `/kredit` (data di
`src/components/landing/credits.ts`, sumber lengkap di `docs/landing-credits.json`). Lisensi CC
mewajibkan atribusi untuk foto produk, jadi halaman itu jangan dihapus selama fotonya dipakai.

## Pemeriksaan

`tests/e2e/landing.spec.ts`. Inspeksi visual (1440, 768, 390 px) memakai `inspect.mjs` dari skill
`design-taste-frontend`: 0 FAIL. Peringatan yang dibiarkan: tidak ada video (halaman dijaga ringan
untuk jaringan lemah), warna petak peach (`--tile-1`) yang memang token platform, jumlah ukuran huruf, dan margin kanan
yang terukur lebih besar karena teks rata kiri di dalam ubin berwarna.
