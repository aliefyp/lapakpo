# Larisin — Rencana Implementasi MVP

Mengacu ke [spec.md](./spec.md). Setiap tahap berakhir dengan sesuatu yang bisa dicoba
dan dites, dan dikerjakan di branch/PR sendiri.

## Tahap 0 — Fondasi proyek

- Next.js (App Router, TypeScript), Tailwind CSS, ESLint + Prettier.
- Supabase CLI untuk database lokal (`supabase start`), migrasi di `supabase/migrations`.
- Vitest (unit/integrasi) dan Playwright (E2E, viewport HP).
- Layout dasar + footer atribusi bitbaki.com.
- **Selesai bila:** `npm run dev`, `npm test`, `npm run e2e` jalan; halaman kosong tampil dengan footer.

## Tahap 1 — Skema database & keamanan

- Migrasi tabel: `stores`, `products`, `pre_orders`, `po_items`, `orders`, `order_items`.
- RLS: publik baca toko/PO dibuka/menu; owner hanya tokonya; `orders` tanpa insert publik.
- Fungsi Postgres `create_order(...)`: kunci baris `po_items` (`FOR UPDATE`), cek batas waktu,
  tanggal & kuota, ambil harga dari DB, insert pesanan + item, hormati `idempotency_key`.
- Seed: 1 toko demo, 1 owner, 4 produk, 2 PO (masing-masing satu tanggal kirim).
- Generate tipe TypeScript dari skema.
- **Selesai bila:** tes integrasi RLS & `create_order` (termasuk 2 pesanan bersamaan berebut kuota terakhir) lulus.

## Tahap 2 — Logika domain (fungsi murni + unit test)

- `jadwal`: PO dibuka?, zona waktu toko. (Awalnya juga rentang tanggal; dihapus, lihat spec "Perubahan setelah MVP".)
- `kuota`: sisa per menu per PO.
- `harga`: subtotal, ongkir, diskon, total, DP & sisa tagihan.
- `whatsapp`: normalisasi nomor, pesan pesanan, pesan "Tanya owner", link `wa.me`.
- `kode`: kode pesanan pendek + token akses.
- **Selesai bila:** unit test lengkap lulus.

## Tahap 3 — Halaman pemesan (lihat & pilih)

- `/{slug}`: logo, tema, langsung ke menu PO yang dibuka (satu PO per toko), PO tutup + "Tanya owner".
- Menu PO: kartu menu + sisa kuota, keranjang (localStorage), bar keranjang bawah.
- 6 tema preset sebagai variabel CSS.
- **Selesai bila:** toko demo bisa dijelajahi di HP, ganti tema di DB mengubah tampilan.

## Tahap 4 — Checkout & pesanan

- Form checkout (ambil: alamat & Maps; antar: alamat + patokan), data pemesan diingat.
- Server action → `create_order`; rate limit per IP + honeypot.
- Error PO tutup / kuota habis dengan detail + tombol "Tanya owner via WhatsApp".
- Halaman pesanan berhasil (link bertoken) + tombol "Kirim ke WhatsApp owner".
- **Selesai bila:** E2E alur pemesan lulus: PO → menu → checkout → link WA benar.

## Tahap 5 — Dashboard owner: pantau pesanan

- Login email owner (Supabase Auth). Navigasi bawah (Pesanan · PO · Menu · Toko) dibuat di Tahap 7, saat halaman PO dan Menu sudah ada.
- Pesanan per PO & tanggal (default terdekat): daftar kartu, ubah status sekali tap, chat pemesan.
- Rekap produksi & daftar antar/ambil + tombol salin teks.
- **Selesai bila:** owner demo bisa melihat dan memproses pesanan dari Tahap 4.

## Tahap 6 — Ubah pesanan & pesanan manual

- Edit pesanan: item/qty, tanggal, alamat, ongkir, diskon, catatan internal; peringatan lewat kuota.
- Status bayar (Belum Bayar / DP + nominal / Lunas) + metode bayar.
- "+ Pesanan" manual (boleh lewati kuota & batas waktu).
- **Selesai bila:** E2E ubah pesanan & pesanan manual lulus; rekap ikut berubah.

## Tahap 7 — Kelola PO & katalog

- Navigasi bawah dashboard: Pesanan · PO · Menu · Toko (ditunda dari Tahap 5).
- Katalog: CRUD produk, upload foto ke Supabase Storage dengan kompresi.
- PO: buat/ubah (menu PO, harga, kuota, jadwal, opsi ambil/antar, alamat override),
  draf → dibuka → ditutup, perpanjang batas waktu.
- **Selesai bila:** owner bisa membuat PO baru dari nol dan menerimanya dari halaman toko.

## Tahap 8 — Pengaturan toko & PWA

- Nama, slug, nomor WA, alamat ambil default, zona waktu, logo, pilih tema (dengan pratinjau).
- Manifest PWA + ikon untuk dashboard.
- **Selesai bila:** semua pengaturan tersimpan dan tercermin di halaman toko.

## Tahap 9 — Rilis & pilot

- Proyek Supabase produksi + deploy Vercel, domain.
- Script/dokumen onboarding manual toko baru.
- Pilot satu siklus PO penuh dengan 1 UMKM; catat masukan.

## Sesudah MVP

Celah dan rencana berikutnya dicatat di `docs/backlog.md`.
