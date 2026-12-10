# Larisin — Backlog sesudah MVP

Celah yang ditemukan saat meninjau apakah Larisin sudah menutup kasus pre-order secara umum (bukan
hanya F&B rumahan), 26 Okt 2026. Dikerjakan satu per satu, masing-masing di branch sendiri; mulai
dengan brainstorming seperti `docs/addons.md` sebelum membangun.

## Prioritas

1. **Varian wajib pilih (ukuran, warna, rasa).** Selesai (31 Okt 2026), lihat
   [varian.md](./varian.md): satu pilihan wajib per menu, harga dan kuota per varian di PO. Belum
   ada: dua dimensi (ukuran × warna), add-on pada menu bervarian, dan mengubah menu biasa jadi
   bervarian; tambahkan bila pilot meminta.
2. **Pemberitahuan pesanan baru ke owner.** Selesai (30 Okt 2026): push PWA
   ([notifikasi.md](./notifikasi.md)) dan pesanan baru langsung di dashboard lewat Realtime
   ([realtime.md](./realtime.md)). Peringatan kuota hampir habis dan PO hampir tutup tidak
   dikerjakan (diputuskan tidak perlu).
3. **Info bayar dan DP untuk pemesan.** Sebagian selesai (27 Okt 2026): info pembayaran teks dan
   QRIS toko tampil di halaman pesanan, dan ongkir flat per PO membuat total langsung pasti. Sisa:
   aturan DP (mis. wajib 50%, dihitung otomatis) dan unggah bukti transfer oleh pemesan. Ditunda
   sampai pilot menunjukkan owner kerepotan mencocokkan transfer lewat chat.

## Berikutnya

4. **Beberapa PO dibuka bersamaan (selesai untuk toko Pro, lihat [spec](./spec.md)), dan estimasi tiba.** PO barang sering paralel dan memakai
   "estimasi akhir November", bukan satu tanggal kirim pasti.
5. **Batas per pemesan.** "Maksimal 2 per orang" untuk drop terbatas, selain kuota total.
6. **Pengiriman antarkota.** Kota/kode pos, kurir ekspedisi, dan nomor resi yang bisa dilihat
   pemesan; ongkir manual sekarang cocok untuk antar lokal saja.
7. **Riwayat lintas PO.** Selesai (8 Des 2026): Laporan punya tombol **Unduh Excel** untuk periode
   yang dipilih (lihat [spec](./spec.md)). Daftar pelanggan sudah ada (halaman Pelanggan, lihat
   [pelanggan.md](./pelanggan.md)).

## Diminta owner (8 Des 2026)

8. **HPP per PO.** Selesai (8 Des 2026), lihat [hpp.md](./hpp.md). HPP bisa diubah per PO, sama seperti harga jual, karena harga bahan baku
   naik-turun. HPP di Menu jadi nilai bawaan saat menu dimasukkan ke PO; laba PO lama tidak
   berubah saat HPP menu diubah.
9. **Penataan ulang halaman detail PO.** Selesai (8 Des 2026), lihat [spec](./spec.md).
   - Tab menjadi: **Pesanan, Produksi, Delivery, Laporan**.
   - Tab Pesanan tanpa kartu "Yang harus dibuat".
   - Tab Produksi tanpa kartu Laba kotor dan Unduh Excel.
   - Tab Laporan: konsepkan laporan PO yang lebih lengkap (brainstorm dulu), termasuk laba kotor.
   - Unduh Excel pindah ke tab Laporan.

## Dari pemilik Larisin (10 Des 2026)

10. **Backoffice untuk pemilik Larisin.** Halaman admin khusus saya (bukan owner toko) untuk
    mengelola platform: daftar toko, mengubah paket Gratis/Pro (sekarang lewat SQL; owner tidak
    boleh mengubahnya, lihat trigger `stores_guard_plan`), mendaftarkan owner baru (sekarang
    manual), dan melihat pemakaian. Brainstorm dulu cakupan dan pengamanannya (peran admin
    terpisah dari owner).
11. **Help center.** Halaman bantuan publik untuk owner dan pemesan: panduan memulai toko,
    membuat PO, mengisi QRIS, cara pemesan membayar, tanya jawab, dan kontak. Brainstorm dulu
    bentuknya (halaman statis di situs, atau tautan bantuan dari dashboard).

## Rencana monetisasi

Arah freemium (Gratis/Pro) dan urutan fitur berbayar ada di [monetisasi.md](./monetisasi.md).
Butir 4 (beberapa PO) dan 7 (riwayat lintas PO) di atas calon fitur Pro pertama. Pembayaran lewat
payment gateway tahap 1 menunggu sinyal pilot.

## Kecil / nanti

- **Kode unik QRIS** (beberapa rupiah di nominal) supaya pembayaran mudah dicocokkan di mutasi.
  Lihat [qris.md](./qris.md); perlu nominal unik per pesanan.
- **Ready stock** (prioritas terendah): jenis PO tanpa tanggal tutup, dengan kuota sebagai stok.
  Sebagian besar tertutup oleh beberapa PO bersamaan; lihat [monetisasi.md](./monetisasi.md).
- Kode promo atau diskon otomatis.
- Daftar tunggu saat kuota habis.
- Akun staf (lebih dari satu orang mengelola toko).
- Pendaftaran owner mandiri (sekarang manual, batasan MVP yang disengaja).
- Tombol cepat "Batalkan pesanan" di kartu (kini lewat Ubah → Status pesanan → Batal).
- Bahasa yang lebih umum di luar F&B: "Menu" → "Produk", "porsi" → "pcs", contoh isian.
