# Pelanggan

Status: **tahap 1 dan 2 dikerjakan** (tabel, pemicu, halaman Pelanggan, saran di form pesanan). Backlog nomor 7 (daftar pelanggan; ekspor Excel tetap tersisa).

Owner mencatat pesanan dari chat WhatsApp lebih cepat: ketik sebagian nama atau nomor, data
pelanggan langsung terisi. Ada juga halaman **Pelanggan** untuk melihat dan memperbaiki datanya.

## Lingkup

- **Hanya sisi owner.** Pemesan tidak mencari data pelanggan. Pencarian berdasarkan nomor WA di
  checkout pemesan membuka kebocoran nama dan alamat orang lain (tanpa akun, siapa pun bisa
  mengetik nomor siapa pun) dan memudahkan pesaing mengambil daftar pelanggan toko. Verifikasi
  OTP butuh WhatsApp API yang di luar MVP. Bila nanti diperlukan: ingat data di perangkat
  pemesan sendiri (localStorage), tanpa pencarian di server. Itu fitur terpisah.
- **Tanpa penanda pelanggan setia** (label, tingkat, badge). Hanya jumlah pesanan dan tanggal
  pesanan terakhir.
- **Tidak termasuk:** ekspor Excel, penggabungan pelanggan dobel, mengedit nomor WA.

## Data

Tabel `customers`, satu baris per pelanggan per toko.

| Kolom                      | Keterangan                                                                                                   |
| -------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `id`, `store_id`           | Kunci dan pemilik toko                                                                                       |
| `wa`                       | Format `62…` (sama dengan `orders.customer_wa`). Unik per `(store_id, wa)`. Identitas, **tidak bisa diedit** |
| `name`                     | Bisa diedit                                                                                                  |
| `fulfillment`              | Cara terima pesanan terbaru (`pickup` / `delivery`); otomatis, tidak diedit owner                            |
| `address`, `address_note`  | Alamat dan patokan, bisa diedit                                                                              |
| `notes`                    | Catatan owner (mis. "alergi kacang"), bisa diedit                                                            |
| `created_at`, `updated_at` |                                                                                                              |

Jumlah pesanan dan pesanan terakhir **tidak disimpan**; dihitung dari `orders` saat dibaca
(pesanan `batal` tidak dihitung) supaya tidak pernah menyimpang. Pelanggan dan pesanan
dihubungkan lewat `(store_id, customer_wa)`, tanpa kunci asing.

RLS: hanya owner toko itu yang boleh membaca dan mengubah, dengan pola yang sama seperti tabel lain.

### Sinkronisasi

- **Pemicu `after insert` pada `orders`** (bukan kode aplikasi), supaya pesanan dari link toko
  dan yang dicatat owner sama-sama tercakup, juga jalur baru di masa depan.
- Pelanggan belum ada: dibuat dari nama, nomor, cara terima, alamat, dan patokan pesanan itu.
- Pelanggan sudah ada: nama, alamat, dan patokan **hanya terisi bila masih kosong, tidak pernah
  ditimpa.** Hasil edit owner selalu menang. Pelanggan pindah rumah: owner mengedit alamatnya
  sekali. Cara terima selalu mengikuti pesanan terbaru (kebiasaan pelanggan, bukan data yang
  dikoreksi), jadi hanya ditampilkan.
- **Mengedit pelanggan tidak mengubah pesanan lama.** Pesanan tetap menyimpan salinannya, jadi
  invoice dan riwayat tidak berubah diam-diam.
- **Pengisian awal satu kali** di migrasi: tiap `(store_id, customer_wa)` dari `orders` menjadi
  satu pelanggan, dengan data dari pesanan terbarunya.
- Menghapus pelanggan tidak menghapus pesanan. Memesan lagi membuatnya muncul sebagai pelanggan baru.

## Tampilan

### Halaman Pelanggan (`/dashboard/pelanggan`)

- Item sidebar **Pelanggan**, setelah Menu dan sebelum Toko.
- Kolom cari (nama atau nomor WA), lalu daftar kartu: nama, nomor, jumlah pesanan, pesanan
  terakhir. Urutan bawaan: yang paling baru memesan.
- Detail pelanggan: nama, alamat, patokan, catatan owner (bisa diedit), nomor (hanya baca),
  cara terima terbaru (hanya tampil), riwayat pesanan (kode, PO, total, status) yang menaut ke detail pesanan,
  dan **Hapus** dengan konfirmasi.
- Tombol **Catat pesanan** di kartu dan di detail: membuka form pesanan dengan data terisi.
- Belum ada pelanggan: empty state biasa.

### Saran di form "Tambah pesanan"

- Kolom **Nama** dan **Nomor WhatsApp** tetap seperti sekarang. Saat diketik, muncul maksimal 5
  saran (nama, nomor, "5 pesanan"), dengan jeda ketik singkat, bisa dipakai dengan keyboard dan
  pembaca layar (`combobox` / `listbox`).
- Memilih saran mengisi nama, nomor, cara terima, alamat, dan patokan. Isinya masih bisa diubah
  untuk pesanan itu saja tanpa mengubah data pelanggan.
- Pelanggan yang tidak ada di daftar tetap diketik penuh; setelah pesanan tersimpan otomatis
  menjadi pelanggan baru.
- Pencarian nomor dinormalkan (`0812…`, `+62 812…`, `62812…` menemukan pelanggan yang sama).

## Pengerjaan

Dua tahap, masing-masing satu branch dan PR:

1. **Tabel dan halaman Pelanggan:** migrasi (tabel, RLS, pemicu, pengisian awal), aksi server
   (cari, ubah, hapus), halaman daftar dan detail, item sidebar.
2. **Saran di form pesanan:** pencarian dan komponen combobox.

## Pengujian

- **`npm run test:db`:** toko lain tidak bisa melihat pelanggan; tidak ada pelanggan dobel;
  pesanan baru hanya mengisi kolom kosong dan tidak menimpa hasil edit; pesanan batal tidak
  dihitung; pengisian awal benar.
- **Unit:** normalisasi nomor, pencocokan nama atau nomor.
- **E2E:** memilih saran mengisi semua kolom; mengedit pelanggan tersimpan dan terlihat di daftar.

## Monetisasi

`docs/monetisasi.md` menempatkan riwayat pelanggan dan ekspor Excel sebagai calon fitur Pro,
tetapi kolom `plan` belum ada. **Dibangun tanpa pembatasan dulu, untuk semua toko.** Bila nanti
masuk Pro, yang digembok cukup halaman Pelanggan; saran di form tetap gratis karena itu inti
"mencatat pesanan lebih cepat". Setelah tahap 1 selesai, perbarui backlog nomor 7: daftar
pelanggan selesai, ekspor Excel tersisa.

## Rencana tahap 1: tabel dan halaman Pelanggan

Branch `pelanggan`. Tidak ada perubahan pada form saran (tahap 2), kecuali `?pelanggan=<id>` di
`/dashboard/pesanan/baru` untuk tombol "Catat pesanan".

### Langkah 0: baca dokumen Next di `node_modules/next/dist/docs/`

`AGENTS.md` mewajibkannya sebelum menulis kode. Yang relevan: `01-app/01-getting-started/`
`03-layouts-and-pages`, `06-fetching-data`, `07-mutating-data` (server action) dan `09-revalidating`.
Ikuti pola halaman yang sudah ada (`PageProps<…>`, `Suspense` dengan skeleton, `refresh()` dari
`next/cache`).

### Langkah 1: migrasi `20261109000000_customers.sql`

- **Tabel `customers`:** `id`, `store_id` (→ `stores`, `on delete cascade`), `wa` (`check` sama
  dengan `orders.customer_wa`), `name` (1–80 karakter), `fulfillment` (enum `fulfillment`, boleh
  null), `address`, `address_note`, `notes`, `created_at`, `updated_at`. `unique (store_id, wa)`.
  Pemicu `touch_updated_at` yang sudah ada.
- **RLS:** aktif. Satu policy `for all to authenticated` dengan `public.owns_store(store_id)` di
  `using` dan `with check`, seperti `addons owner write`. Tidak ada policy baca publik.
- **Indeks:** `orders (store_id, customer_wa)` supaya hitungan per pelanggan cepat.
- **Fungsi pemicu `sync_customer_from_order()`:** `security definer`, `search_path = ''`, karena
  pesanan dari link toko dibuat oleh pemesan tanpa akun dan tidak boleh menulis `customers`
  langsung. `insert … on conflict (store_id, wa) do update` dengan `coalesce` yang mempertahankan
  nilai lama dan hanya mengisi yang kosong. Dipasang `after insert on public.orders`, sehingga
  `create_order` dan `create_manual_order` (dan jalur baru) tercakup tanpa mengubah keduanya.
- **View `customer_summaries`** (`security_invoker = true`, jadi RLS `orders` dan `customers` tetap
  berlaku): kolom `customers` ditambah `order_count` (pesanan bukan `batal`) dan `last_order_at`.
- **Pengisian awal:** satu `insert … select distinct on (store_id, customer_wa)` dari `orders`;
  nama dan cara terima dari pesanan terbaru, alamat dan patokan dari pesanan terbaru yang beralamat.
- Setelah itu: `npm run db -- db reset && npm run db:types`.

### Langkah 2: logika murni dan tesnya

- `src/lib/domain/whatsapp.ts`: `waSearchKey(input)` mengubah `0812…`, `+62 812…`, `62812…` menjadi
  awalan `62812…` untuk `like`; mengembalikan `null` bila bukan angka (berarti cari nama).
- Tes unit di sampingnya, juga untuk pelolosan `%` dan `_` pada pola `ilike` nama.

### Langkah 3: aksi server `src/app/dashboard/pelanggan/actions.ts`

- `updateCustomer(id, prev, form)`: pola `useActionState` seperti `savePo`. Mengubah nama,
  alamat, patokan, catatan; `wa` dan cara terima tidak pernah dibaca dari form. Pesan galat dalam
  bahasa yang sama dengan form pesanan. Selalu `.eq("store_id", store.id)`.
- `deleteCustomer(id)`: `flash("Pelanggan dihapus.")` lalu `redirect` ke daftar. Pesanan tidak
  disentuh.

### Langkah 4: halaman

- `/dashboard/pelanggan` (`OwnerPage wide`): form cari `GET` dengan `?q=` (tanpa skrip),
  `ListSkeleton`, daftar kartu (`card`, `Tile`, `Pill` untuk jumlah pesanan), `EmptyState` bila
  kosong. Maksimal 100 baris, urut `last_order_at` menurun (null terakhir).
- `/dashboard/pelanggan/[id]`: `CustomerForm` (komponen klien, `Field`/`inputClass` yang sudah ada),
  nomor WA hanya baca, riwayat pesanan (20 terbaru) yang menaut ke `/dashboard/pesanan/[id]`,
  `ConfirmButton` + `dangerAction` untuk Hapus, tombol "Catat pesanan".
- `pesanan/baru/page.tsx`: bila `?pelanggan=` berisi uuid yang cocok dengan pelanggan toko ini,
  `initial` diisi dari situ; selain itu diabaikan. Pemilih PO sudah menyalin seluruh query, jadi
  parameter ini tidak hilang saat PO diganti.
- `owner-nav.tsx`: item **Pelanggan** (ikon `Users`) antara Menu dan Toko; bilah bawah HP menjadi
  `grid-cols-5` (cek di 320 px); tambahkan `pelanggan` ke pola halaman form yang menyembunyikan
  bilah bawah.

### Langkah 5: pengujian

- **`tests/integration/customers.test.ts`** (`npm run test:db`): pesanan pertama membuat pelanggan;
  pesanan kedua dengan nomor sama tidak membuat baris baru; nama hasil edit tidak ditimpa; alamat
  kosong terisi dari pesanan berikutnya; pesanan batal tidak dihitung; owner toko lain dan `anon`
  tidak melihat apa pun; pengisian awal dari pesanan lama.
- **`tests/e2e/pelanggan.spec.ts`**: seed demo menghasilkan pelanggan (pemicu jalan saat `db
reset`); cari "rina"; ubah alamat dan simpan; "Catat pesanan" membuka form dengan data terisi.
- Sebelum commit: `npm run lint && npm run typecheck && npm test && npm run test:db`.

### Langkah 6: dokumen

`DESIGN.md` (halaman Pelanggan dan item navigasi), status di dokumen ini, dan backlog nomor 7
(daftar pelanggan selesai, ekspor Excel tersisa).

### Risiko dan keputusan terbuka

- **Cara terima** (diputuskan): selalu mengikuti pesanan terbaru dan hanya ditampilkan; nama,
  alamat, patokan, dan catatan menang bila diedit owner.
- Tes database butuh Docker dan Supabase lokal (`npm run db -- start`).
- Tanpa penomoran halaman di daftar; 100 pelanggan teratas dan pencarian cukup untuk 1–3 toko
  awal. Tambahkan bila ada toko yang melewatinya.

## Tahap 2: saran di form "Tambah pesanan" (dikerjakan)

- **Pencarian:** aksi server `searchCustomers` (`src/app/dashboard/pelanggan/actions.ts`) dengan
  `suggestionSearch` (`src/lib/domain/customers.ts`): baru mencari setelah 2 huruf atau 3 angka,
  maksimal 5 hasil, yang paling baru memesan lebih dulu, hanya pelanggan toko ini. Aturan nama
  atau awalan nomor sama dengan halaman Pelanggan (`customerSearch`).
- **Komponen:** `useCustomerSuggest` (`src/components/owner/customer-suggest.tsx`), pola
  `combobox`/`listbox` yang dipakai bersama oleh kolom Nama dan Nomor WhatsApp. Jeda ketik 200 ms;
  hasil yang datang terlambat dibuang; daftar hanya muncul setelah pengguna mengetik, jadi isian
  yang terisi dari halaman Pelanggan tidak memunculkannya.
- **Form:** `OrderEditor` mendapat prop `suggestCustomers` (hanya halaman pesanan baru). Nama,
  nomor, alamat, dan patokan menjadi kolom terkendali supaya memilih saran mengisi semuanya,
  termasuk alamat yang hanya dirender saat "Diantar".
- **Tes:** unit untuk `customerSearch` dan `suggestionSearch`; e2e mengetik nama (panah, Enter,
  Esc) dan nomor (ketukan), dan memastikan isian masih bisa diubah. Tes e2e lain yang membuat
  pesanan kini juga menghapus pelanggan yang dibuat pemicu.
