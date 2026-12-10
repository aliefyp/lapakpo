# QRIS dinamis

Status: **dikerjakan** (8 Des 2026). Gratis untuk semua paket; lihat keputusan di
[monetisasi.md](./monetisasi.md#pembayaran-diputuskan-8-des-2026).

Pemesan melihat QRIS toko dengan **nominal tagihan sudah terisi**, jadi cukup scan dan bayar.
Uang tetap langsung ke rekening owner; Lapak PO tidak memegang dana dan tidak memakai gateway.

## Cara kerja

1. Owner mengunggah gambar QRIS di Pengaturan Toko. Di peramban, gambar dibaca dengan `jsqr`
   (`src/lib/qris-decode.ts`) untuk mendapat teks QRIS statisnya. Hasilnya diperiksa
   (`parseQris`): format EMV, CRC benar, versi 01, ada merchant account dan mata uang 360. Bila
   lolos, nama merchant ditampilkan ("QRIS terbaca (…)"); bila tidak, owner diberi tahu dan gambar
   tetap tampil apa adanya.
2. Server memeriksa ulang teks itu sebelum menyimpannya di `stores.payment_qris_payload` (migrasi
   `20261210010000_qris_dinamis.sql`). Teks ini sama dengan isi gambar yang sudah publik, jadi
   bukan rahasia. Gambar dihapus atau diganti = teks dibaca ulang atau dikosongkan.
3. Halaman pesanan (`/{slug}/pesanan/{kode}`) membuat QRIS dinamis di server
   (`dynamicQris`): tag 01 menjadi `12`, nominal masuk tag 54 sebelum tag yang nomornya lebih besar,
   CRC16 (tag 63) dihitung ulang. Tag lain, termasuk merchant dan NMID, tidak disentuh. QR digambar
   dengan `qrcode`.

## Nominal

- Belum bayar: total tagihan. DP: sisa tagihan. Lunas atau batal: tidak ada QR.
- **Ongkir menyusul** (PO dinamis, ongkir belum diisi): total belum pasti, jadi seluruh bagian
  **Cara bayar** (rekening dan QRIS) disembunyikan dan pemesan diminta menunggu kabar ongkir
  lewat pemberitahuan (`Alert`) di halaman pesanan. Begitu owner mengisi ongkir, Cara bayar dan QR
  bernominal muncul.
- Nominal bulat rupiah, 1 sampai 13 digit.

## Belum ada

- **Kode unik** beberapa rupiah supaya mutasi mudah dicocokkan: perlu menyimpan nominal unik per
  pesanan dan mengubah total, jadi ditunda (backlog).
- Owner masih menandai Lunas manual. Tidak ada pembacaan mutasi rekening.
- Perlu diuji dengan QRIS toko asli di beberapa aplikasi (m-banking BCA/BRI/Mandiri, GoPay, OVO,
  DANA, ShopeePay): tidak semua penerbit QRIS menerima nominal yang diisi dari luar.
