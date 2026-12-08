# Larisin — Panduan Rilis

Langkah untuk menjalankan Larisin di produksi (Supabase + Vercel) dan mendaftarkan toko pertama.

## 1. Supabase (database, login, foto)

1. Buat project baru di [supabase.com](https://supabase.com). Pilih region **Southeast Asia (Singapore)**.
2. Di komputer dengan repo ini:
   ```bash
   npx supabase login
   npx supabase link --project-ref <project-ref>
   npx supabase db push          # menjalankan semua migrasi di supabase/migrations
   ```
   Jangan jalankan `supabase/seed.sql` di produksi: isinya data demo.
3. **Authentication → Sign In / Providers**:
   - Email: aktif. **Allow new users to sign up: aktif** (pendaftaran mandiri lewat Google; lihat
     [pendaftaran.md](./pendaftaran.md) untuk setup Google).
   - Confirm email boleh dimatikan; akun dibuat sudah terkonfirmasi oleh skrip.
4. **Authentication → URL Configuration**: Site URL = domain produksi (mis. `https://larisin.id`).
5. Catat dari **Project Settings → API Keys**: Project URL, publishable key, secret key.
   Secret key hanya untuk server/skrip, jangan pernah dipasang di variabel `NEXT_PUBLIC_*`.

Bucket Storage `toko` dan kebijakannya dibuat otomatis oleh migrasi.

## 2. Vercel (hosting)

1. Import repo `aliefyp/larisin` di [vercel.com](https://vercel.com), framework Next.js.
2. Environment variables (Production dan Preview):

   | Nama                                   | Nilai                |
   | -------------------------------------- | -------------------- |
   | `NEXT_PUBLIC_SUPABASE_URL`             | Project URL Supabase |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key      |
   | `SUPABASE_SECRET_KEY`                  | Secret key           |

   Notifikasi pesanan baru (opsional; tanpa tiga variabel ini push nonaktif diam-diam). Buat
   kuncinya sekali dengan `npx web-push generate-vapid-keys`. Jangan diganti sesudahnya: semua
   langganan owner jadi tidak berlaku dan harus diaktifkan ulang.

   | Nama                           | Nilai                                       |
   | ------------------------------ | ------------------------------------------- |
   | `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Kunci publik                                |
   | `VAPID_PRIVATE_KEY`            | Kunci privat (rahasia, hanya di server)     |
   | `VAPID_SUBJECT`                | `mailto:` email Anda, mis. `mailto:a@b.com` |

   Rancangan lengkap: [notifikasi.md](./notifikasi.md).

   Peta untuk menandai titik alamat (opsional). Tanpa variabel ini, pemesan dan owner tetap bisa
   menandai titik lewat tombol "Pakai lokasi saya sekarang" (GPS perangkat), tetapi tanpa peta dan
   pencarian tempat.

   | Nama                              | Nilai                         |
   | --------------------------------- | ----------------------------- |
   | `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | API key Google Maps (browser) |

   Cara membuat key di [Google Cloud Console](https://console.cloud.google.com):
   1. Buat atau pilih project, lalu aktifkan billing (Google memberi kuota gratis bulanan).
   2. **APIs & Services → Library**: aktifkan **Maps JavaScript API** dan **Places API (New)**.
   3. **APIs & Services → Credentials → Create credentials → API key**.
   4. Batasi key itu: **Application restrictions → Websites**, isi `https://<domain>/*` (dan
      `http://localhost:3000/*` untuk pengembangan); **API restrictions** hanya dua API di atas.
      Key ini terlihat di browser, jadi pembatasan inilah pengamannya.
   5. Opsional: pasang batas kuota harian di **Quotas** supaya tagihan tidak melonjak.

3. Deploy, lalu sambungkan domain di **Settings → Domains**.

## 3. Mendaftarkan toko baru

```bash
SUPABASE_URL=https://<project-ref>.supabase.co \
SUPABASE_SECRET_KEY=<secret key> \
node scripts/tambah-toko.mjs \
  --email owner@contoh.com --nama "Dapur Bunda" --slug dapur-bunda --wa 081234567890 \
  [--alamat "Jl. ..."] [--zona Asia/Makassar]
```

Skrip mencetak kata sandi sementara. Kirim ke owner bersama link `https://<domain>/masuk`, lalu minta owner:

1. Masuk dan mengganti kata sandi di **Toko → Ganti kata sandi**.
2. Melengkapi **Toko** (logo, alamat ambil, tema).
3. Mengisi **Menu**, membuat **PO**, lalu menyalin link toko ke bio Instagram / WhatsApp.
4. Memasang dashboard di layar utama HP (menu browser → _Tambahkan ke layar utama_).

## 4. Uji coba (pilot) satu siklus PO

- [ ] Owner membuat PO dan membagikan link.
- [ ] Minimal 5 pesanan nyata masuk lewat link, termasuk ambil sendiri dan diantar.
- [ ] Owner mengonfirmasi lewat WhatsApp, mengisi ongkir/DP, memajukan status.
- [ ] Rekap produksi dan daftar antar dipakai di hari produksi.
- [ ] Catat kendala dan masukan owner maupun pemesan.

## Catatan operasional

- Batas pesanan per IP disimpan di memori server, jadi berlaku per instance Vercel. Ini cukup untuk uji coba;
  pindahkan ke penyimpanan bersama (mis. Upstash) bila trafik besar.
- Pemesan memakai link pesanan bertoken; jangan membagikan link pesanan orang lain.

## Pemecahan masalah

**Halaman toko "Halaman tidak ditemukan"**: toko dengan slug itu memang tidak ada di database.
Cek di SQL Editor: `select slug, name from stores;`. Untuk data demo, jalankan isi `supabase/seed.sql`
di SQL Editor; untuk toko sungguhan, pakai `scripts/tambah-toko.mjs`.

**Halaman toko "Toko belum bisa dimuat"**: aplikasi tidak bisa membaca Supabase. Penyebabnya tercetak di
terminal `npm run dev` (baris `[storefront] gagal membaca ...`). Yang paling sering:

- `.env.local` salah atau belum terisi. Setelah mengubahnya, hentikan dan jalankan ulang `npm run dev`.
- Migrasi belum dijalankan (`relation ... does not exist` / `PGRST205`): jalankan `npx supabase db push`.
- Key salah (`Invalid API key`): salin ulang publishable key dari **Project Settings → API Keys**.
