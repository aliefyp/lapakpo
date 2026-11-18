# Pendaftaran mandiri (Google)

Siapa pun bisa masuk atau mendaftar dari `/masuk` dengan akun Google. Email dan kata sandi tetap
ada untuk akun yang dibuat manual (`scripts/tambah-toko.mjs`).

## Alur

1. Tombol daftar di landing → `/daftar`, atau `/masuk` → **Lanjut dengan Google** (PKCE). Browser
   dalam aplikasi ditolak Google, jadi `/masuk` menampilkan petunjuk membuka Chrome atau Safari.
2. Google mengembalikan ke `/auth/callback`: kode ditukar menjadi sesi, lalu RPC `ensure_store`
   membuat **toko draf** bila pengguna belum punya (nama "Toko {nama depan}", slug acak
   `toko-xxxxx`, WhatsApp kosong). Idempoten dan aman dipanggil bersamaan.
3. Toko belum pernah di-onboarding (`stores.onboarded_at` kosong) → `/mulai`; selain itu → `/dashboard`.
4. `/mulai`: langkah 1 nama dan link, langkah 2 WhatsApp dan alamat ambil, lalu layar selesai.
   **Lewati dulu** ada di setiap langkah: mengisi `onboarded_at` dan langsung ke Dashboard.
5. Selama `wa_number` kosong: toko **tidak terlihat pemesan** (RLS `stores public read` hanya
   meloloskan toko ber-WhatsApp atau milik pemanggil) dan Dashboard menampilkan kartu "Lengkapi
   data toko" ke Pengaturan Toko.

## Keputusan

- Toko dibuat oleh fungsi di server, bukan trigger di `auth.users`: trigger juga jalan untuk akun
  yang dibuat skrip dan menghasilkan dua toko.
- Pendaftaran terbuka untuk semua akun Google. `enable_signup` berlaku global, jadi secara teknis
  pendaftaran email lewat API juga terbuka; hasilnya hanya toko draf yang tidak terlihat publik.
- Akun lama dianggap selesai onboarding (`onboarded_at = created_at` di migrasi).

## Setup produksi (dikerjakan owner proyek)

1. **Google Cloud Console** → APIs & Services → Credentials → Create credentials → OAuth client ID
   (Web application).
   - Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`
   - OAuth consent screen: nama aplikasi Lapak PO, scope default (email, profile, openid). Ubah
     status ke **In production** supaya tidak dibatasi pengguna uji.
2. **Supabase Dashboard** → Authentication → Providers → Google: aktifkan, isi Client ID dan
   Client Secret.
3. **Supabase** → Authentication → Sign In / Providers: **Allow new users to sign up** aktif
   (sebelumnya dimatikan).
4. **Supabase** → Authentication → URL Configuration: Site URL = domain produksi, dan tambahkan
   `https://<domain>/auth/callback` ke Redirect URLs (juga untuk URL preview Vercel bila perlu).
5. `npx supabase db push` untuk migrasi `20261031010000_signup.sql`.

## Mencoba di lokal

Google dimatikan di `supabase/config.toml` karena butuh client sungguhan. Untuk mencoba: buat OAuth
client dengan redirect `http://127.0.0.1:54321/auth/v1/callback`, isi `client_id`, ekspor
`SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET`, ubah `enabled = true`, lalu `npm run db -- stop && start`.
Tes otomatis memakai akun kata sandi yang tokonya draf (`tests/e2e/pendaftaran.spec.ts`).

## Di luar cakupan

Verifikasi email, menautkan akun Google ke akun kata sandi yang sudah ada dengan email berbeda.
Beranda `/` sekarang berupa landing pemasaran, lihat [landing.md](./landing.md).
