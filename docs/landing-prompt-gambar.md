# Prompt gambar AI untuk potret landing

Empat potret menggantikan foto stok Unsplash di `public/landing/` (`potret-1.jpg` sampai
`potret-4.jpg`). Kode tidak perlu diubah selama nama berkas dan urutannya sama; posisi potong ada di
`src/components/landing/people.tsx` (`PORTRAITS`) dan bisa disetel bila wajah bergeser.

## Spesifikasi

- Rasio **4:5 tegak**, minimal 1600 x 2000 px, simpan sebagai JPG di bawah ~250 KB (kompres).
- Dari pinggang ke atas, wajah di tengah dengan ruang di atas kepala; kartu dipotong 3:4, lingkaran,
  pil, dan lengkung, jadi jangan menaruh hal penting di tepi.
- Tanpa teks, logo, merek, atau watermark. Fotorealistis, cahaya studio merata.
- Latar: bidang warna datar dengan bentuk geometris besar (lingkaran, setengah lingkaran, blok)
  dalam palet platform: lime `#d4ef6a`, krem-hijau `#edf8c6`, lavender `#e6e4fb`, navy `#1f2030`.
  Referensi: potret di kartu berwarna pada desain InsightPod yang Anda bagikan.
- Orang Indonesia, ekspresi ceria dan natural, pose hidup (tersenyum, memegang barang jualan).
  Gambar ini ilustrasi jenis penjual, bukan pengguna sungguhan; jangan dipakai dengan klaim itu.

## Prompt

Awalan umum untuk semuanya:

> Photorealistic studio portrait, waist-up, Indonesian [orang], warm genuine smile, soft even studio
> lighting, flat colored backdrop with large bold geometric shapes (circle, half circle) in lime
> green #d4ef6a, pale lime #edf8c6, lavender #e6e4fb and deep navy #1f2030, subject centered with
> headroom, vertical 4:5 composition, sharp focus, no text, no logos, no watermark.

1. `potret-1.jpg` (makanan dan kue): _[orang]_ = perempuan sekitar 35 tahun berhijab pastel dan
   celemek sederhana, memegang nampan kue lapis warna-warni sambil tersenyum lebar.
2. `potret-2.jpg` (baju dan fashion): _[orang]_ = laki-laki muda sekitar 28 tahun, kaus oversize
   dan kacamata, memegang setumpuk kaus terlipat dan gantungan baju, ekspresi percaya diri dan ceria.
3. `potret-3.jpg` (jastip): _[orang]_ = perempuan sekitar 30 tahun berambut tergerai, memegang
   beberapa paper bag belanja dan satu kardus paket kecil, tampak antusias.
4. `potret-4.jpg` (kerajinan): _[orang]_ = ibu sekitar 45 tahun dengan blus batik sederhana,
   memegang gerabah tanah liat buatan tangan dengan kedua tangan, senyum hangat.

Urutan ini penting: kartu "Apa pun yang dijual lewat PO" memakai urutan 1 sampai 4, manifesto
memakai nomor 3, dan kolase di blok penutup memakai nomor 1 sampai 3.

## Setelah gambar jadi

1. Taruh di `public/landing/` dengan nama di atas (timpa yang lama).
2. Hapus entri potret dari `docs/landing-credits.json` dan `src/components/landing/credits.ts`
   (foto buatan sendiri tidak butuh kredit Unsplash), serta ubah kalimat di `/kredit` yang menyebut
   Unsplash.
3. Jalankan `npm run lint && npm run typecheck && npm test` dan
   `npx playwright test tests/e2e/landing.spec.ts`.
