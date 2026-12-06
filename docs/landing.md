# Landing (`/`)

Halaman pemasaran satu halaman untuk calon owner. Statis (tanpa membaca sesi), jadi ikut prerender.
Tombol daftar menuju `/daftar` (langsung ke Google; browser dalam aplikasi diarahkan ke petunjuk di
`/masuk`), `/contoh` adalah toko contoh tanpa database, dan pengukurannya ada di
[pengukuran.md](./pengukuran.md). Kode: `src/app/page.tsx` dan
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

1. **Header** menempel: wordmark ber-tinta (kontras), pintasan, Masuk, dan tombol Daftar gratis
   berwarna lime.
2. **Hero** setinggi minimal satu layar penuh, di atas kanvas polos (tanpa panel berwarna): judul dengan blok lime pada "tanpa rekap
   chat.", paragraf besar dengan garis lime pada frasa kunci, ajakan, dan
   chip jenis jualan yang mengambang serta bergeser berbeda saat digulir, dan bentuk geometris
   datar di pinggir (lingkaran, setengah lingkaran, cincin, bunga, kilau; `shapes.tsx`).
3. **Manifesto:** pernyataan yang menyala kata demi kata, rata kiri, ditemani potret dengan
   gelembung chat yang menumpuk (`manifesto.tsx`).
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

## Bukti utama (`payoff.tsx`)

Tepat di bawah hero, memakai bahasa visual landing yang sama (judul, kartu `rounded-[2rem]`, navy dan
lime seperti bagian Harga): chat contoh di kartu putih, rekap produksi dan daftar antar di kartu navy.
Angkanya dihitung dari `sample-orders.ts`, jadi selalu cocok dengan chat. Tema toko (spanduk) tidak
dipakai di sini karena terasa seperti halaman lain. Lapak PO tidak membaca chat: teksnya
menyebut pesanan masuk lewat link, dan yang dari chat dicatat owner di form. `/contoh/pesan`
melanjutkan toko contoh sampai pesan WhatsApp dan rekap pemilik toko, tanpa menyimpan apa pun.

## Bahasa dan posisi WhatsApp

- Gaya bahasa lebih ramah: "kamu", "bikin", "nggak perlu", bukan "Anda". Contoh tampilan produk
  (potongan UI) tetap memakai suara aplikasi.
- **WhatsApp bukan bagian dari sistem, hanya penghubung.** Inti Lapak PO adalah mekanisme order dan
  rekap yang rapi dan terstruktur. Tulisan di landing: pesanan tercatat rapi dan rekap otomatis;
  WhatsApp "tetap buat ngobrol" dan konfirmasi. Langkah 4 di alur berjudul "WhatsApp jadi
  penghubung".

## Interaksi mikro

Tombol (panah bergeser dan berputar), chip hero (membesar dan miring), kartu jenis penjual (foto membesar, foto produk berputar), kotak fitur dan harga (terangkat),
gelembung FAQ (bergeser), tombol kembali ke atas, garis progres baca di bilah atas
(`animation-timeline: scroll()`), panah gulir di hero, gelembung chat di sekitar potret manifesto
yang bergoyang, dan bentuk di footer yang melompat saat disentuh kursor. Semua di `landing.css`
dan kelas Tailwind `motion-safe:` / `@media (hover: hover)`; mati di `prefers-reduced-motion`.

## Footer

Ide dari footer.design: kata merek raksasa yang terpotong di tepi bawah, dengan tumpukan bentuk
ceria (`shapes.tsx`) di dasarnya (gaya Chaosmos/Nothin'). Di atasnya: kalimat singkat, tombol
daftar, tautan, atribusi bitbaki.com, dan "kembali ke atas".

## SEO dan performa

- `metadata` lengkap di `src/app/page.tsx` (judul, deskripsi, kata kunci, canonical, Open Graph,
  Twitter), data terstruktur JSON-LD (`SoftwareApplication` dan `FAQPage` dari
  `faq-data.ts`, sumber yang sama dengan tampilan FAQ), `src/app/robots.ts`,
  `src/app/sitemap.ts`, dan `src/app/opengraph-image.tsx` (1200x630). `/kredit` ber-`noindex`.
- Satu `h1`, hierarki `h2`/`h3` berurutan, teks alternatif pada foto, tautan deskriptif.
- Halaman statis (prerender); gambar lewat `next/image` (AVIF/WebP, `sizes`, lazy kecuali hero).
- Diukur pada build produksi dengan simulasi HP (jaringan lambat, CPU 4x lebih pelan): LCP 1,1 dtk,
  CLS 0, JS 225 KB, CSS 21 KB, gambar 130 KB setelah menggulir seluruh halaman. Lighthouse tidak
  bisa diunduh di lingkungan kerja ini, jadi jalankan manual sebelum rilis.

## Referensi desain

Referensi user (landing "TaskTide": panel lembut, chip mengambang) dipakai sebagai arah, bukan untuk
ditiru. Referensi tambahan: Linear (pernyataan yang menyala bertahap, produk besar di layar
pertama), Framer (produk langsung di hero), Lemon Squeezy (blok warna datar yang tegas), dan pola
Framer/Webflow marketplace untuk sticky scrolling (panel menempel dengan konten bergulir).

## Foto

- **Produk** (dimsum, kue lapis, kaos, camilan Tokyo, gerabah): Wikimedia Commons (CC BY-SA 4.0,
  CC BY 2.0, CC0), di `public/landing/`.
- **Potret orang** (`potret-ai-1..4.jpg`): dibuat dengan AI oleh pemilik proyek (prompt di
  `docs/landing-prompt-gambar.md`), tokoh fiktif orang Indonesia dengan latar bentuk geometris palet
  platform. Dipakai di manifesto, kartu jenis penjual, dan kolase di CTA. Bukan pengguna Lapak PO,
  dan teks di dekatnya tidak mengklaim demikian; `/kredit` menyebut bahwa potretnya buatan AI.
  Berkas asli beresolusi penuh disimpan di luar repo; yang ada di `public/landing/` sudah dikecilkan
  (1400-1600 px, JPG ~240-340 KB). Nama berkas dan posisi potong ada di
  `src/components/landing/people.tsx`.

Kredit tidak ditampilkan di footer; tautan kecil "Kredit foto" mengarah ke `/kredit` (data di
`src/components/landing/credits.ts`, sumber lengkap di `docs/landing-credits.json`). Lisensi CC
mewajibkan atribusi untuk foto produk, jadi halaman itu jangan dihapus selama fotonya dipakai.

## Pemeriksaan

`tests/e2e/landing.spec.ts`. Inspeksi visual (1440, 768, 390 px) memakai `inspect.mjs` dari skill
`design-taste-frontend`: 0 FAIL. Peringatan yang dibiarkan: tidak ada video (halaman dijaga ringan
untuk jaringan lemah), warna petak peach (`--tile-1`) yang memang token platform, jumlah ukuran huruf, dan margin kanan
yang terukur lebih besar karena teks rata kiri di dalam ubin berwarna.
