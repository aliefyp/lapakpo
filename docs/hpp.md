# Modal per porsi (HPP) dan laba per PO

Owner mengisi modal per porsi (HPP) tiap menu, varian, dan add-on. Dashboard PO lalu menampilkan
**laba kotor** PO itu. Paket: **Gratis** (input HPP dan laba per PO). Laporan laba bulanan, tren, dan
margin per menu masuk **Plus** (lihat `docs/monetisasi-gratis-plus.md`), belum dikerjakan di sini.

## Istilah di UI

- Label field: **Modal per porsi (HPP)**, opsional, dengan petunjuk "Bahan + kemasan untuk satu porsi.
  Hanya terlihat oleh Anda." Banyak owner tidak kenal "HPP", semua paham "modal".
- Di dashboard PO: **Laba kotor**, **Nilai pesanan**, **Modal**.

## Data

| Tabel / kolom              | Isi                                                                       |
| -------------------------- | ------------------------------------------------------------------------- |
| `product_costs`            | `product_id` (PK, FK `products` on delete cascade), `hpp` integer ≥ 0     |
| `addon_costs`              | `addon_id` (PK, FK `addons` on delete cascade), `hpp` integer ≥ 0         |
| `order_items.hpp`          | Salinan HPP menu per porsi saat baris dibuat; NULL = belum diisi saat itu |
| `order_items.addons[].hpp` | Salinan HPP add-on di salinan add-on yang sudah ada (jsonb)               |

**HPP tidak disimpan di `products`/`addons`.** Kedua tabel itu bisa dibaca publik (halaman pemesan
membacanya tanpa login) dan RLS berlaku per baris, bukan per kolom. `product_costs` dan
`addon_costs` hanya bisa dibaca dan ditulis owner tokonya.

Menu tanpa baris di `product_costs` berarti HPP belum diisi (bukan 0). HPP 0 sah (mis. menu titipan).

### Salinan di pesanan

Pemicu `before insert` di `order_items` (security definer, satu-satunya yang membaca biaya untuk
pesanan dari pemesan) mengisi:

- `hpp` dari `product_costs` menu baris itu, bila `hpp` belum diisi;
- `hpp` di tiap salinan add-on yang belum punya kunci `hpp`, dari `addon_costs`.

`replace_order_items` (owner mengubah isi pesanan) membawa `hpp` lama baris yang sama seperti harga
dan nama, jadi mengubah jumlah tidak mengubah modal lama. Salinan add-on lama dibawa utuh.

Salinan mencegah laba PO lama berubah saat owner menaikkan HPP karena harga bahan naik.

### HPP per PO

Harga bahan naik-turun, jadi form PO punya field **Modal per porsi (HPP) di PO ini** untuk tiap menu
(tabel `po_item_costs`, migrasi `20261210000000`, hanya bisa diakses owner). Kosong = ikut HPP menu.
Diisi = berlaku untuk **semua pesanan PO itu**, termasuk yang sudah masuk (trigger
`po_item_costs_apply` memperbarui salinan di pesanan), sehingga laba, Laporan, dan ekspor sama.
Dikosongkan lagi = salinan kembali ke HPP menu saat itu. PO lain tidak berubah. HPP add-on tetap
per katalog.

## Perhitungan

Fungsi murni `poProfit` (`src/lib/domain/profit.ts`), per PO, pesanan **Batal tidak dihitung**:

- Nilai pesanan = Σ qty × (harga + harga add-on) − diskon. **Ongkir tidak dihitung** (diteruskan ke
  kurir).
- Modal = Σ qty × (HPP menu + HPP add-on).
- HPP per baris: salinan di pesanan; bila kosong, HPP saat ini dari katalog (supaya PO yang sedang
  berjalan langsung punya laba setelah owner mengisi HPP); bila tetap kosong, baris itu **belum
  lengkap**.
- Laba kotor = nilai pesanan − modal. Margin = laba ÷ nilai pesanan.

Bila ada baris yang belum lengkap, laba ditandai **sementara** dan daftar menu/add-on tanpa HPP
ditampilkan dengan tautan ke form-nya. Baris tanpa HPP tidak pernah dihitung sebagai modal 0.

## Tampilan

- **Form menu**: field HPP di bagian Harga (menu satu harga) dan di tiap kartu varian.
- **Form add-on**: field HPP di bawah harga tambahan.
- **Dashboard PO → tab Laporan**: kartu **Laba kotor** di kolom samping.
  Isi: laba kotor besar, lalu nilai pesanan, modal, margin. Keadaan:
  - belum ada pesanan aktif: "Belum ada pesanan.";
  - belum ada HPP sama sekali: ajakan mengisi modal per porsi di Menu;
  - sebagian HPP kosong: "Laba sementara" + daftar yang belum diisi.
- Teks rekap yang disalin ke WhatsApp **tidak** memuat laba (sering diteruskan ke tim dapur).

## Di luar cakupan

- HPP dari resep/bahan baku, laba bulanan/tren/margin per menu (Plus).
