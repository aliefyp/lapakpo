# Add-on menu

Tambahan opsional yang bisa dipilih pemesan untuk sebuah menu, mis. Dimsum + Mentai (+Rp 5.000).
Disepakati lewat brainstorming 26 Okt 2026.

## Keputusan

- **Bentuk:** tambahan opsional, boleh lebih dari satu per menu (bukan varian wajib pilih satu).
- **Kepemilikan:** daftar add-on milik toko, dibuat sekali, lalu dipasang ke menu mana saja.
- **Di PO:** ikut otomatis bersama menunya dengan harga dari daftar add-on; tanpa kuota.
  Bahan habis → owner menonaktifkan add-on (hilang dari semua PO).
- **Jumlah:** add-on berlaku per baris keranjang (pola GoFood). "Dimsum + Mentai ×2" dan
  "Dimsum ×1" adalah dua baris.
- **Penyimpanan pesanan:** salinan JSON di `order_items.addons`.

## Data

- `addons` (`id`, `store_id`, `name`, `price ≥ 0`, `is_active`, `sort`, `created_at`); RLS seperti
  `products`, publik hanya membaca yang aktif.
- `product_addons` (`product_id`, `addon_id`, PK gabungan); pemicu memastikan satu toko.
- `order_items.addons jsonb not null default '[]'` berisi `[{id, name, price}]`.
- Subtotal baris = (`price` + Σ harga add-on) × `qty`; `recalc_order_subtotal` ikut diubah.
- `create_order` menerima item `{po_item_id, qty, addon_ids[]}`; nama dan harga add-on diambil dari
  database; add-on nonaktif atau tidak terpasang ditolak; kuota menu dihitung dari total `qty` per
  `po_item_id` lintas baris.
- Pesanan lama: `addons = []`. Menghapus add-on hanya membuang pemasangan dan menyembunyikannya;
  salinan di pesanan tetap.

## Owner

- Halaman Menu punya tab **Menu** dan **Add-on** (garis bawah). Navigasi tetap tiga.
- Tab Add-on: kartu (nama, "+Rp 5.000", "Dipakai di 2 menu: …", Ubah, Nonaktifkan dengan
  konfirmasi). Form `/dashboard/menu/addon/baru`: nama, harga tambahan (boleh 0), centang menu.
- Form menu: bagian "Add-on" berisi centang add-on toko. Keduanya menulis `product_addons`.
- Form PO tidak berubah; menu menampilkan "Add-on: Mentai, Ekstra keju".

## Pemesan

- Menu tanpa add-on tidak berubah (stepper langsung).
- Menu dengan add-on: keterangan "Bisa tambah …"; "Tambah" membuka lembar pilihan (centang add-on,
  stepper, "Tambah ke keranjang · Rp …"). Baris menu menampilkan "N di keranjang".
- Kunci baris keranjang = menu + add-on terurut; keranjang lama dibaca sebagai tanpa add-on.
- Checkout: add-on di bawah nama menu, harga per porsi, stepper per baris; kuota per menu. Add-on
  yang baru dinonaktifkan ditolak server (`addon_unavailable` dengan `addon_id` dan namanya);
  "Hapus tambahan itu" melepas add-on dari barisnya tanpa membuang porsinya.
- Lembar dirender di luar daftar menu (state di `Menu`), supaya gaya baris menu tema tidak ikut.
- Lembar memakai kelas `t-*`, jadi ikut keenam tema. Teks WhatsApp dan status pesanan menulis
  add-on di bawah menunya.

## Dashboard

- Kartu: "Dimsum + Mentai ×2, Dimsum ×1"; pencarian ikut nama add-on.
- Rekap produksi: total porsi per menu, rincian add-on di bawahnya; ikut di teks WA dan daftar antar.
- Form tambah/ubah pesanan: tiap menu tetap satu baris dengan stepper (porsi tanpa add-on); di
  bawahnya sub-baris "+ Mentai" dengan stepper sendiri, dan "Dengan add-on" yang membuka panel cepat
  untuk menambah satu porsi dengan add-on terpilih. Owner boleh melewati kuota; add-on nonaktif tetap
  di baris lama (harga lama dipertahankan `replace_order_items`) tapi tak bisa dipilih untuk baris baru.
- Invoice: add-on di bawah nama menu, harga satuan termasuk add-on dengan rincian kecil.
- Seed: "Taburan keju +Rp 5.000" di Bolu Pandan (Risoles tetap tanpa add-on supaya tes stepper
  dan kuota yang ada tidak berubah).

## Pengujian

- `npm run test:db`: penolakan add-on nonaktif/tak terpasang, harga dari database, kuota lintas
  baris, subtotal termasuk add-on.
- Unit: kunci baris keranjang, rekap add-on, teks WhatsApp, invoice.
- E2E: owner membuat dan memasang add-on; pemesan memesan dengan dan tanpa add-on; rekap, kartu dan
  invoice benar.
