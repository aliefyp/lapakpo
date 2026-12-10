# Larisin — Desain MVP

Aplikasi pre-order untuk UMKM homemade F&B.

> Status: disetujui (brainstorming) · Nama sementara: **Larisin** · Domain: belum ditentukan
> Dipersembahkan gratis oleh **bitbaki.com** (atribusi di dalam aplikasi)

## 1. Tujuan & cakupan

Owner UMKM homemade F&B memasang satu link di bio Instagram / WhatsApp. Pemesan membuka link,
memilih PO dan menu, checkout, lalu mengirim ringkasan pesanan ke WhatsApp owner. Owner memantau
pesanan per PO (setiap PO punya satu tanggal kirim: rekap produksi, daftar antar/ambil) dari HP.

**Pengguna awal:** 1–3 UMKM yang didaftarkan manual oleh admin (tanpa pendaftaran mandiri).

**Di luar cakupan MVP (ditunda):**

- Pembayaran di aplikasi (QRIS). Pembayaran diurus di luar aplikasi; owner menandai status bayar manual.
  Opsi lanjutan: QRIS statis → dinamis (nominal pas + kode unik, mis. lib `verssache/qris-dinamis`),
  lalu payment gateway bila volume besar.
- Ongkir otomatis (zona/jarak). Ongkir "menyusul", diisi owner per pesanan.
- Notifikasi WhatsApp otomatis (API). Diganti tombol `wa.me` dengan pesan terisi otomatis.
- Pendaftaran owner mandiri, langganan berbayar, halaman admin.

## 2. Stack

- **Next.js** (App Router, TypeScript), server-rendered, mobile-first, PWA untuk dashboard owner.
- **Supabase**: Postgres, Auth (login email owner), Storage (logo & foto menu), Row Level Security.
- **Vercel** untuk hosting.
- Semua teks UI dalam Bahasa Indonesia.

## 3. Halaman

### Pemesan (tanpa login)

1. **Halaman toko** `/{slug}`: logo + tema toko, langsung ke menu PO yang sedang dibuka; bila tidak ada, pesan "belum ada PO" + PO sebelumnya.
   PO tutup / menu habis ditampilkan dengan tombol **"Tanya owner via WhatsApp"**. Link PO lama yang sudah
   tutup menampilkan pita PO yang sedang dibuka sebagai jalan ke menu terbaru.
2. **Menu PO**: tanggal kirim PO, menu + sisa kuota, bar keranjang menempel di bawah.
3. **Checkout**: nama, nomor WA, ambil sendiri / diantar.
   - Ambil: tampil alamat pengambilan, link Google Maps, jam ambil.
   - Antar: isi alamat + patokan; ongkir "menyusul, dikonfirmasi owner".
   - Jam (opsional), catatan. Data pemesan diingat di perangkat (localStorage).
4. **Pesanan berhasil** `/{slug}/pesanan/{kode}?t={token}`: ringkasan, alamat ambil (bila ambil),
   tombol **"Kirim ke WhatsApp owner"** (pesan terisi otomatis).
5. **Atribusi**: footer "Dibuat dengan ❤ oleh bitbaki.com" di semua halaman pemesan & dashboard;
   opsional satu baris di pesan WA.

### Owner (login), navigasi bawah: Pesanan · PO · Menu · Toko

1. **Pesanan**: dipilih per PO lewat chip PO (default: PO dengan tanggal kirim terdekat mulai hari ini;
   draf tanpa pesanan disembunyikan). Pita PO: nama, tanggal kirim, status PO, ringkasan. Tab:
   - _Daftar pesanan_: kartu per pesanan, ubah status sekali tap, chat pemesan sekali tap.
   - _Rekap produksi_: total qty per menu (tanpa pesanan Batal). Tombol **Salin rekap**.
   - _Daftar antar / ambil_: alamat, WA, link Maps. Tombol **Salin daftar antar**.
   - **Ubah pesanan**: item & qty, alamat, ongkir, diskon, DP, catatan internal; total dihitung ulang.
   - **+ Pesanan manual**: form seperti checkout; boleh melewati kuota & batas waktu.
2. **PO**: buat/ubah PO: judul, deskripsi, menu PO (dari katalog, harga & kuota per PO), jadwal,
   opsi ambil/antar, alamat ambil (override), status draf → dibuka → ditutup. Satu toko hanya bisa membuka satu PO dalam satu waktu, kecuali toko paket Pro (lihat di bawah).
   Memperpanjang batas waktu membuka kembali PO. Daftar PO: PO yang dibuka di atas, tautan "Lihat n pesanan"
   ke dashboard PO itu; link toko (satu-satunya link yang dibagikan) selalu membuka PO yang sedang dibuka.
3. **Menu (katalog)**: produk induk: foto, nama, deskripsi, harga dasar, aktif/nonaktif.
4. **Toko**: nama, slug, nomor WA, alamat ambil default, zona waktu (default WIB), logo, tema preset.

### Admin

Tanpa UI. Toko & akun owner dibuat via dashboard Supabase / script seed.

## 4. Modul (batas tanggung jawab)

| Modul         | Tanggung jawab                                                                           |
| ------------- | ---------------------------------------------------------------------------------------- |
| **Katalog**   | CRUD produk                                                                              |
| **Jadwal**    | "PO ini, tanggal X: boleh dipesan? menu apa? sisa kuota berapa?" (fungsi murni + query)  |
| **Pemesanan** | Buat pesanan di server: validasi batas waktu, tanggal, kuota, harga dalam satu transaksi |
| **Owner**     | Baca/rekap/ubah pesanan, kelola PO, toko                                                 |
| **WhatsApp**  | Normalisasi nomor (`08…`/`+62…` → `62…`), penyusun pesan `wa.me`                         |
| **Tema**      | Preset → variabel CSS (warna + font) untuk halaman pemesan                               |

## 5. Data

| Tabel         | Kolom utama                                                                                                                                                                                                                                                                                                                                    |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stores`      | slug, name, logo_url, theme_key, wa_number, pickup_address, pickup_maps_url, timezone, owner_id                                                                                                                                                                                                                                                |
| `products`    | store_id, name, description, photo_url, base_price, is_active                                                                                                                                                                                                                                                                                  |
| `pre_orders`  | store_id, title, description, status (draft/open/closed), closes_at, delivery_date, allow_pickup, allow_delivery, pickup_address, pickup_maps_url, pickup_time_note                                                                                                                                                                            |
| `po_items`    | pre_order_id, product_id, price, quota (nullable, per PO), sort                                                                                                                                                                                                                                                                                |
| `orders`      | store_id, pre_order_id, code (mis. `BB-7K3P`), access_token, customer_name, customer_wa, fulfillment (pickup/delivery), address, address_note, delivery_date, time_note, notes, subtotal, shipping_fee, discount, total, status, payment_status, paid_amount, payment_method, source (link/manual), internal_note, idempotency_key, timestamps |
| `order_items` | order_id, po_item_id, product_name (snapshot), price (snapshot), qty                                                                                                                                                                                                                                                                           |

**PO dianggap dibuka** bila `status = open` dan `now() < closes_at` (tanpa cron).
Paling banyak satu PO berstatus `open` per toko, kecuali toko paket Pro (`stores.plan = 'pro'`). Aturan ini dijaga trigger `pre_orders_one_open_check` (kode
23505), bukan indeks unik, karena bergantung pada toko. Membuka PO menutup otomatis PO `open` lain
yang sudah lewat batas tutup. `plan` hanya bisa diubah dari luar aplikasi (role `postgres`,
trigger `stores_guard_plan`): owner tidak bisa menjadikan tokonya Pro sendiri.
**Kuota** = per `po_item` (per PO); terpakai = jumlah qty pesanan non-Batal.

### Status

- **Pesanan:** Baru → Dikonfirmasi → Diproses → Siap → Dikirim (khusus antar) → Selesai; atau **Batal**.
  Owner boleh melompati tahap. Batal tidak dihitung ke kuota & rekap.
- **Bayar:** Belum Bayar → DP (nominal, tampil sisa tagihan) → Lunas.
  Metode bayar opsional: Transfer / QRIS / COD / Tunai.

### Keamanan (RLS)

- Publik: baca toko, PO yang dibuka, menu PO. Tidak bisa insert langsung ke `orders`.
- Pesanan dibuat lewat server action (service role) dengan validasi penuh; harga diambil dari DB.
- Pemesan melihat pesanan hanya via link bertoken acak.
- Owner: baca/tulis hanya baris milik tokonya.

## 6. Kasus khusus

- **PO tutup saat checkout** → ditolak dengan pesan jelas + tombol "Tanya owner via WhatsApp"
  (pesan berisi isi keranjang, PO, tanggal, alasan).
- **Kuota habis saat submit** → sebut menu & sisa kuota; pemesan bisa kurangi qty, atau "Tanya owner".
  Cek kuota + insert dalam satu transaksi (lock baris `po_items`).
- Owner menindaklanjuti dengan perpanjang PO / tambah kuota / pesanan manual.
- **Edit owner melebihi kuota** → peringatan, tetap boleh disimpan.
- **Tap ganda / sinyal putus** → `idempotency_key` per checkout.
- **Pemesan tidak menekan tombol WA** → pesanan tetap tercatat (Baru); owner bisa chat dari dashboard.
- **Spam** → rate limit per IP + honeypot; owner menandai Batal.
- **Zona waktu** → batas tutup & "besok" dihitung sesuai zona waktu toko.
- **Foto besar** → kompres saat upload.

## 7. Tema preset

5–6 preset (warna + font), hanya untuk halaman pemesan: Krem Klasik, Pastel, Hijau Daun,
Coklat Bakery, Minimal Hitam-Putih, Ceria. Dashboard owner satu gaya.

## 8. Pengujian

- **Unit:** logika jadwal (PO dibuka, batas tutup per zona waktu), sisa kuota,
  total (subtotal + ongkir − diskon, DP/sisa), normalisasi nomor WA, penyusun pesan WA.
- **Integrasi:** pembuatan pesanan ke Supabase lokal, termasuk dua pesanan bersamaan berebut kuota terakhir.
- **E2E (Playwright, viewport HP):** alur pemesan (PO → menu → checkout → link WA);
  alur owner (buat PO, ubah status, pesanan manual, perpanjang PO).
- **Pilot:** satu UMKM menjalankan satu siklus PO penuh sebelum UMKM berikutnya.

## Perubahan setelah MVP

- **PO satu tanggal kirim** (migrasi `20261024000000_po_single_delivery_date.sql`): setiap PO punya satu
  `delivery_date`; semua pesanannya dikirim di tanggal itu dan ikut pindah bila tanggal PO diubah. Mode
  "pemesan memilih tanggal" (rentang, H-n, tanggal libur) dihapus. Kuota kini per PO (`po_items.quota`).
- **Satu PO dibuka per toko** (migrasi `20261025000000_one_open_po.sql`): link toko selalu langsung ke menu
  PO yang dibuka; form PO menonaktifkan "Dibuka" selama PO lain masih menerima pesanan.
- **Banyak PO dibuka bersamaan** (migrasi `20261205000000_multi_po.sql`, kolom `stores.multi_po`): untuk
  toko ber-izin, link toko menampilkan daftar PO yang dibuka (langsung ke menu bila hanya satu), dan
  halaman PO menampilkan PO terbuka lainnya. Form PO tidak lagi memblokir "Dibuka". Toko lain tetap
  satu PO.
- **Pemesan memilih tanggal antar/ambil** (migrasi `20261207000000_pilih_tanggal.sql`, kolom
  `pre_orders.delivery_dates`): owner mengisi satu atau beberapa tanggal di PO (maks. 14). Satu tanggal
  berjalan seperti sebelumnya. Beberapa tanggal: pemesan wajib memilih salah satu yang belum lewat
  saat checkout; tanggal antar dan ambil sama; kuota tetap total per PO. `delivery_date` PO tetap
  tanggal paling awal (urutan, Laporan). Tanggal yang sudah dipilih pesanan aktif tidak bisa dihapus
  dari PO; pesanan manual dan ubah pesanan memilih tanggalnya sendiri. Halaman PO menyaring pesanan,
  rekap produksi, dan daftar antar per tanggal (`?tanggal=`).
- **Pinpoint peta** (migrasi `20261208000000_pinpoint_peta.sql`, kolom `*_lat`/`*_lng` di `stores`,
  `pre_orders`, `orders`, `customers`): titik lokasi opsional untuk alamat ambil toko/PO, alamat antar
  pesanan, dan alamat pelanggan. Peta Google (pin tetap di tengah, peta yang digeser, pencarian tempat,
  tombol lokasi saya) bila `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` terpasang; tanpa key hanya lokasi
  perangkat. Alamat teks tetap wajib dan jadi acuan utama. Titik toko menggantikan link Google Maps
  yang dulu ditempel (link lama tetap dipakai sampai owner menandai titik). Link "Buka Maps" di
  daftar antar, rekap WA daftar antar, dan pesan WhatsApp pemesan memakai titik bila ada. Pelanggan
  mendapat titik dari pesanannya hanya bila alamatnya kosong atau sama, dan titik yang sudah ada
  tidak ditimpa.
- **Dashboard per PO**: chip tanggal + pilihan PO diganti chip PO; rekap produksi dan daftar antar yang
  disalin menyebut nama PO dan tanggal kirimnya.
- **Ekspor Excel** (`/dashboard/laporan/ekspor?bulan=&rentang=`): kartu "Unduh Excel untuk
  pembukuan" di bawah Laporan, periode sama dengan yang sedang dilihat (tanggal kirim, lintas PO).
  Tiga sheet: **Per PO** (pesanan, batal, omzet, dibayar, sisa tagihan, baris Total), **Pesanan**
  (satu baris per pesanan: tanggal pesan di zona waktu toko, pemesan, cara terima, alamat dan titik,
  status, bayar, rincian tagihan, catatan) dan **Item** (satu baris per menu, harga add-on per porsi,
  HPP). Pesanan batal ikut dengan status Batal tapi tidak ditagih dan tidak masuk omzet. Angka tetap
  angka (bisa dijumlah di Excel). Diberi label PRO (calon fitur berbayar; belum dibatasi).
  Ekspor per PO (`/dashboard/po/{id}/ekspor`): kartu yang sama di tab Rekap produksi, berisi semua
  pesanan PO itu di semua tanggal kirimnya, dengan sheet yang sama.
- **Paket Gratis / Pro** (migrasi `20261209000000_paket_pro.sql`, enum `store_plan`, kolom
  `stores.plan`, menggantikan `multi_po`): toko yang dulu ber-izin banyak PO dan toko demo menjadi
  Pro. Hanya pemilik Larisin yang bisa mengubah paket (trigger `stores_guard_plan`). Pro: beberapa
  PO dibuka bersamaan (trigger `pre_orders_one_open_check`), Laporan rentang 3/6/12 bulan dengan
  pembanding periode sebelumnya, laba kotor dan margin, tab Menu dan Pelanggan, serta ekspor Excel.
  Gratis: Laporan Ringkasan 1 bulan (omzet, pesanan, rata-rata, pelanggan, grafik tanpa laba) dan
  Belum lunas; bagian Pro tampil dengan penanda PRO. Batas ditegakkan di server: rentang dari URL
  dipaksa 1 bulan, tab Pro tidak memuat data, dan route ekspor membalas 403. Kartu Laba kotor di
  tab Rekap PO tetap untuk semua paket.
- **Data tidak ditulis berderet dengan pemisah titik** di UI: tiap angka punya kolom atau labelnya
  sendiri (teks WhatsApp yang disalin tidak termasuk).
- **Detail PO** punya empat tab: **Pesanan** (papan/tabel saja), **Produksi** (rekap produksi),
  **Delivery** (daftar antar dan ambil), **Laporan**. Tautan lama `?tab=rekap` dan `?tab=antar` tetap
  berlaku. Tab Laporan mengikuti saringan tanggal: omzet, pesanan, pelanggan, rata-rata; penjualan
  per menu (terjual, kuota, omzet, laba, add-on); pembayaran; antar/ambil dan
  ongkir (per tanggal bila beberapa); laba kotor; dan unduh Excel (Pro).
- **QRIS dinamis** (migrasi `20261210010000_qris_dinamis.sql`, `stores.payment_qris_payload`): kode
  QRIS dibaca dari gambar QRIS toko, lalu halaman pesanan menampilkan QR dengan nominal tagihan
  (atau sisa DP) terisi. Gratis untuk semua paket. Rincian di [qris.md](./qris.md).
