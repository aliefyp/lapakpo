# Varian menu

Pilihan wajib per menu (ukuran, rasa, warna) dengan harga dan kuota sendiri per varian.
Disepakati lewat brainstorming 30 Okt 2026.

## Keputusan

- **Bentuk:** satu pilihan wajib per menu (mis. Ukuran: S, M, L). Bukan dua dimensi, bukan sekadar
  label. Pemesan boleh mengambil beberapa varian sekaligus (2 × M dan 1 × L).
- **Di mana diatur:** varian didefinisikan di menu (katalog); harga dan kuota diisi per PO, seperti
  menu biasa.
- **Kuota:** hanya per varian (kosong = tanpa batas). Tidak ada kuota total menu.
- **Pendekatan:** varian adalah menu anak yang dikelompokkan di bawah satu menu induk. Anak adalah
  `products` dan `po_items` biasa, sehingga penguncian kuota, `create_order`, keranjang, rekap,
  invoice, dan teks WhatsApp yang sudah teruji tidak berubah. Alternatif tabel varian terpisah
  (`po_item_variants`, `order_items.variant_id`) ditolak karena menyentuh logika kuota transaksional.

## Data

- `products.variant_label` (induk: dibedakan menurut apa, mis. "Ukuran"), `products.parent_id` (anak → induk),
  `products.variant_name` (anak: "M"). Induk `parent_id` kosong dan `variant_label` terisi; anak
  sebaliknya; menu biasa keduanya kosong. Hanya satu tingkat, satu toko.
- **Induk tidak bisa dipesan:** pemicu menolaknya masuk `po_items`. Add-on belum didukung untuk menu
  bervarian: pemicu menolak pemasangannya pada induk maupun anak.
- **Nama:** `name` anak disusun pemicu menjadi "<induk> · <varian>" dan disusun ulang bila nama
  induk berubah; kategori anak mengikuti induk. Karena itu `create_order` dan semua yang membaca
  `name` tidak berubah. Pesanan lama menyimpan salinan nama. Induk maksimal 50 karakter dan varian
  25, supaya gabungannya tetap di bawah batas 80.
- `save_product_group(product_id, group, variants)`: menyimpan induk dan semua anak dalam satu
  transaksi (security invoker, jadi RLS owner berlaku). Minimal dua varian. Varian yang dibuang dan
  belum pernah masuk PO dihapus; yang sudah pernah dipakai disembunyikan (`is_active = false`).
- Nama varian unik per induk (tanpa membedakan huruf besar kecil).

## Pemesan

- Induk tampil sebagai satu baris ("mulai Rp …" bila harga varian berbeda; "Habis" bila semua habis)
  dengan tombol "Pilih <label>". Lembar pilihan (seperti lembar add-on) berisi satu baris per varian:
  harga, sisa, dan stepper sendiri; varian habis tidak bisa ditambah. Di bawah tiap baris ada
  keterangan bila tombol berhenti ("Batas sisa tercapai") atau bila sebagian sudah di keranjang
  ("1 sudah di keranjang"). Baris induk meringkas keranjang per varian ("S 1, M 2 di keranjang").
- Keranjang dan checkout tidak berubah: tiap varian satu baris menu biasa ("Kaos Polos · M ×2").
- Pencarian mencocokkan nama induk dan varian; kategori mengikuti induk.

## Owner

- Form menu: saklar "Menu ini punya varian" (hanya saat membuat menu baru), "Dibedakan menurut" (di dalam blok Varian), dan
  daftar varian (nama, harga dasar, foto opsional, sembunyikan). Menu biasa tidak bisa diubah jadi
  induk. Varian diubah lewat induknya.
- Katalog: satu kartu per induk: "3 varian · Rp 85.000 – Rp 90.000" dan "Ukuran: S, M, L" (varian tersembunyi dihitung terpisah).
- Form PO: induk sebagai kelompok; mencentangnya menambahkan semua varian aktif, masing-masing
  dengan harga dan kuota sendiri; varian boleh dilepas per PO.
- Form pesanan manual, rekap produksi, dan daftar antar menampilkan varian sebagai baris menu biasa
  (rekap otomatis rinci per ukuran).

## Pengujian

DB: pemicu (induk tidak masuk PO, satu tingkat, satu toko, penamaan dan penamaan ulang), kuota per
varian saat dua pesanan berebut, atomnya `save_product_group`, RLS. Unit: pengelompokan baris induk,
validasi varian. E2E: owner membuat menu bervarian dan PO; pemesan memilih 2 × M dan 1 × L; rekap
rinci per ukuran; varian habis tidak bisa dipilih; menu biasa tetap stepper.

## Istilah

Satu kata: **varian** untuk tiap nilai (S, M, L); atributnya dilabeli "Dibedakan menurut" (Ukuran).
Hasil review Impeccable 30 Okt 2026 menemukan "pilihan" dan "varian" bercampur.

## Di luar cakupan

Dua dimensi (ukuran × warna), add-on pada menu bervarian, mengubah menu biasa jadi induk,
pengelompokan visual varian di rekap produksi dan form pesanan manual.
