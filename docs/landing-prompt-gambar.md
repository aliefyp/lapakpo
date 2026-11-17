# Prompt gambar AI untuk potret landing

> **Status:** sudah dipakai (18 Nov 2026). Hasil generate dipasang sebagai
> `public/landing/potret-ai-1.jpg` sampai `potret-ai-4.jpg` (nama baru supaya cache gambar lama
> tidak ikut tersajikan). Dokumen ini dipertahankan untuk membuat ulang atau menambah potret.

Empat potret menggantikan foto stok. Untuk mengganti, timpa berkas `potret-ai-N.jpg` (atau ganti
namanya, lalu ubah `src/components/landing/people.tsx`); posisi potong ada di
`src/components/landing/people.tsx` (`PORTRAITS`) dan bisa disetel bila wajah bergeser.

Urutan penting: kartu "Apa pun yang dijual lewat PO" memakai nomor 1 sampai 4, manifesto memakai
nomor 3, dan kolase di blok penutup memakai nomor 1 sampai 3.

## 1. Spesifikasi teknis

| Hal            | Nilai                                                                                                                   |
| -------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Rasio          | **4:5 tegak** (mis. 1632 x 2040; kalau model hanya menawarkan 3:4 atau 2:3, tidak apa-apa, jangan 16:9)                 |
| Ukuran minimal | 1600 x 2000 px. Hasil di bawah itu: upscale 2x (Magnific, Topaz, atau upscaler bawaan)                                  |
| Format akhir   | JPG, kualitas 82 sampai 88, di bawah ~250 KB per berkas (squoosh.app atau ImageOptim)                                   |
| Bingkai        | Pinggang ke atas. Kepala di sepertiga atas, **ruang kosong di atas kepala ~12%**. Wajah tepat di tengah horizontal      |
| Aman dipotong  | Kartu dipotong 3:4 (tepi kiri dan kanan hilang ~10%), lingkaran, pil, dan lengkung. Jangan taruh barang penting di tepi |
| Dilarang       | Teks, logo, merek, watermark, tulisan di kaus atau kemasan, jari tambahan                                               |

## 2. Anchor konsistensi (tempel di setiap prompt)

Supaya empat gambar terasa satu sesi pemotretan, pakai blok yang sama persis di semuanya, hanya
bagian _[SUBJEK]_ yang diganti.

**Gaya foto**

> Photorealistic commercial studio portrait, shot on a full-frame camera with an 85mm f/2.8 lens at
> eye level, soft large softbox key light from the front-left with gentle fill so skin tones are even
> and natural, subtle skin texture, crisp focus on the eyes, shallow depth of field, clean
> color-graded look, vertical 4:5 composition, waist-up, subject centered with generous headroom.

**Latar (sama di keempatnya, hanya susunan bentuk yang beragam)**

> Seamless studio backdrop made of large flat matte color blocks and bold geometric shapes (one big
> circle, one half circle, one rounded rectangle) in exactly these colors: lime green #d4ef6a, pale
> lime #edf8c6, lavender #e6e4fb and deep navy #1f2030. Flat vector-like color fields, no gradients,
> no texture, no props on the wall, shapes sit behind the subject without touching the face.

**Ekspresi**

> Warm genuine smile, relaxed natural pose, looking directly at the camera, confident and friendly.

**Negative prompt** (untuk Stable Diffusion, Flux, Leonardo, dan alat yang punya kolomnya; di
Midjourney pakai `--no`)

> text, letters, logo, watermark, brand names, extra fingers, deformed hands, fused fingers, extra
> limbs, plastic skin, over-smoothed skin, uncanny eyes, asymmetrical eyes, cartoon, illustration,
> 3d render, harsh shadows, blown highlights, busy background, gradient background, cropped head,
> cropped hands, low resolution, blurry

## 3. Prompt lengkap per gambar

Susun urutannya: **subjek + gaya foto + latar + ekspresi**. Contoh siap tempel di bawah sudah
menyatukan keempatnya.

### `potret-1.jpg`: makanan dan kue

> A cheerful Indonesian woman in her mid-30s wearing a pastel mint hijab and a simple cream apron over
> a plain blouse, holding a wooden tray of colorful layered kue lapis cakes in front of her chest with
> both hands, tray fully in frame and hands clearly visible with five natural fingers.
> Photorealistic commercial studio portrait, shot on a full-frame camera with an 85mm f/2.8 lens at
> eye level, soft large softbox key light from the front-left with gentle fill, even natural skin tones,
> subtle skin texture, crisp focus on the eyes, vertical 4:5, waist-up, subject centered with generous
> headroom. Seamless studio backdrop of large flat matte color blocks and bold geometric shapes (a big
> lavender #e6e4fb circle behind her shoulder, a deep navy #1f2030 half circle bottom-left, pale lime
> #edf8c6 and lime green #d4ef6a blocks), flat color, no gradients, no texture. Warm genuine smile,
> looking at the camera. No text, no logos, no watermark.

### `potret-2.jpg`: baju dan fashion

> A confident young Indonesian man around 28 with short tousled black hair and round glasses, wearing an
> oversized plain off-white t-shirt, holding a neat stack of folded colorful plain t-shirts against his
> chest with one arm and a wooden clothes hanger in the other hand, no prints or text on any garment.
> Photorealistic commercial studio portrait, shot on a full-frame camera with an 85mm f/2.8 lens at
> eye level, soft large softbox key light from the front-left with gentle fill, even natural skin tones,
> subtle skin texture, crisp focus on the eyes, vertical 4:5, waist-up, subject centered with generous
> headroom. Seamless studio backdrop of large flat matte color blocks and bold geometric shapes (a big
> lime green #d4ef6a circle behind him, a deep navy #1f2030 rounded rectangle bottom-right, pale lime
> #edf8c6 and lavender #e6e4fb blocks), flat color, no gradients, no texture. Big friendly smile,
> looking at the camera. No text, no logos, no watermark.

### `potret-3.jpg`: jastip

> An enthusiastic Indonesian woman around 30 with long loose black hair, wearing a simple lavender
> knit top, holding two plain unbranded kraft paper shopping bags in one hand and a small plain
> brown cardboard parcel box in the other, bags and box clearly visible, no printed text or logos.
> Photorealistic commercial studio portrait, shot on a full-frame camera with an 85mm f/2.8 lens at
> eye level, soft large softbox key light from the front-left with gentle fill, even natural skin tones,
> subtle skin texture, crisp focus on the eyes, vertical 4:5, waist-up, subject centered with generous
> headroom. Seamless studio backdrop of large flat matte color blocks and bold geometric shapes (a big
> pale lime #edf8c6 circle behind her, a lime green #d4ef6a half circle at the top-right, a deep navy
> #1f2030 block on the lower left), flat color, no gradients, no texture. Excited bright smile,
> looking at the camera. No text, no logos, no watermark.

### `potret-4.jpg`: kerajinan

> A warm Indonesian woman around 45 with her hair in a neat low bun, wearing a simple earth-tone batik
> blouse with a subtle small pattern, holding a handmade terracotta clay pot against her waist with
> both hands, hands relaxed and clearly visible with five natural fingers, clay texture visible.
> Photorealistic commercial studio portrait, shot on a full-frame camera with an 85mm f/2.8 lens at
> eye level, soft large softbox key light from the front-left with gentle fill, even natural skin tones,
> subtle skin texture, crisp focus on the eyes, vertical 4:5, waist-up, subject centered with generous
> headroom. Seamless studio backdrop of large flat matte color blocks and bold geometric shapes (a big
> deep navy #1f2030 circle behind her head, a lime green #d4ef6a half circle bottom-left, lavender
> #e6e4fb and pale lime #edf8c6 blocks), flat color, no gradients, no texture. Gentle proud smile,
> looking at the camera. No text, no logos, no watermark.

## 4. Catatan per alat

- **ChatGPT / gambar OpenAI, Gemini, Imagen:** tempel prompt utuh. Tambahkan di akhir: "Vertical 4:5
  aspect ratio. Do not add any text." Hex warna sering dibaca sebagai perkiraan; periksa hasilnya.
- **Midjourney:** prompt utuh + `--ar 4:5 --style raw --v 7` (atau versi terbaru), negative lewat
  `--no text, logo, watermark, extra fingers, gradient, 3d render, cartoon`. Pakai tombol Vary
  (Subtle) untuk memperbaiki tangan.
- **Flux / Stable Diffusion:** pakai kolom negative prompt di atas; resolusi 1024 x 1280 lalu
  upscale 2x; guidance sedang (sekitar 3,5 untuk Flux). Pakai ADetailer atau inpainting khusus
  wajah dan tangan bila perlu.
- **Konsistensi antar gambar:** generate ke-4 gambar dalam satu sesi dengan model dan seed gaya yang
  sama. Kalau latarnya tidak seragam, buat gambar 1 dulu, lalu pakai "style reference" atau
  "image prompt" (Midjourney `--sref`, Flux Redux, ChatGPT "buat dengan gaya yang sama") untuk tiga
  lainnya.
- **Warna latar meleset:** jangan paksa lewat prompt berulang. Perbaiki di editor: pilih bidang
  latar, sesuaikan hue ke hex target. Pastikan tidak ada gradasi di latar.

## 5. Pemeriksaan kualitas sebelum dipasang

Buka gambar di ukuran penuh dan periksa:

1. **Tangan:** lima jari tiap tangan, memegang barang dengan wajar. Ulangi atau perbaiki bila janggal.
2. **Mata dan gigi:** simetris, tidak berkilau aneh, gigi tidak menyatu.
3. **Teks tersembunyi:** tidak ada huruf di kaus, kardus, paper bag, atau batik. Hapus bila ada.
4. **Tepi rambut dan hijab:** tidak ada pita warna atau tepi tajam (tanda potongan latar).
5. **Wajah di tengah:** kartu dipotong 3:4 dan lingkaran memotong sekitar 10% di kiri dan kanan.
   Tes cepat: potong gambar jadi 3:4 dan lingkaran; wajah dan barang jualan harus tetap utuh.
6. **Kontras dengan chip produk:** foto produk bundar menempel di sudut kiri bawah kartu; jangan ada
   hal penting di pojok itu.
7. **Keaslian:** orang di gambar adalah fiktif. Jangan dibuat menyerupai orang sungguhan, dan
   jangan dipakai dengan klaim bahwa mereka pengguna.

## 6. Setelah gambar jadi

1. Taruh di `public/landing/` dengan nama di atas (timpa yang lama).
2. Hapus entri potret dari `docs/landing-credits.json` dan `src/components/landing/credits.ts`
   (gambar buatan sendiri tidak butuh kredit Unsplash), serta ubah kalimat di `/kredit` yang menyebut
   Unsplash.
3. Jalankan `npm run lint && npm run typecheck && npm test` dan
   `npx playwright test tests/e2e/landing.spec.ts`.
