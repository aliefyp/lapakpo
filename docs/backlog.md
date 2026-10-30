# Larisin — Backlog sesudah MVP

Celah yang ditemukan saat meninjau apakah Larisin sudah menutup kasus pre-order secara umum (bukan
hanya F&B rumahan), 26 Okt 2026. Dikerjakan satu per satu, masing-masing di branch sendiri; mulai
dengan brainstorming seperti `docs/addons.md` sebelum membangun.

## Prioritas

1. **Varian wajib pilih (ukuran, warna, rasa).** Celah terbesar di luar F&B: tiap varian biasanya
   punya harga dan kuota sendiri. Sekarang hanya ada add-on opsional, jadi owner harus membuat menu
   terpisah per varian.
2. **Pemberitahuan pesanan baru ke owner.** Push PWA selesai (30 Okt 2026), lihat
   [notifikasi.md](./notifikasi.md): langganan perangkat, kartu aktivasi di Dashboard, bagian
   Notifikasi di Toko, dan kiriman dari checkout. Sisa: penanda langsung di dashboard lewat Supabase
   Realtime (papan PO bertambah sendiri, toast "Pesanan baru dari …", angka "Baru" di menu Pre Order;
   cek batas koneksi Realtime di halaman harga Supabase sebelum rilis), lalu peringatan kuota hampir
   habis dan PO hampir tutup di atas fondasi push yang sama.

3. **Info bayar dan DP untuk pemesan.** Sebagian selesai (27 Okt 2026): info pembayaran teks dan
   QRIS toko tampil di halaman pesanan, dan ongkir flat per PO membuat total langsung pasti. Sisa:
   aturan DP (mis. wajib 50%, dihitung otomatis) dan unggah bukti transfer oleh pemesan.

## Berikutnya

4. **Beberapa PO dibuka bersamaan, dan estimasi tiba.** PO barang sering paralel dan memakai
   "estimasi akhir November", bukan satu tanggal kirim pasti.
5. **Batas per pemesan.** "Maksimal 2 per orang" untuk drop terbatas, selain kuota total.
6. **Pengiriman antarkota.** Kota/kode pos, kurir ekspedisi, dan nomor resi yang bisa dilihat
   pemesan; ongkir manual sekarang cocok untuk antar lokal saja.
7. **Riwayat lintas PO.** Daftar pelanggan langganan dan ekspor Excel untuk pembukuan; rekap kini
   hanya per PO.

## Kecil / nanti

- Kode promo atau diskon otomatis.
- Daftar tunggu saat kuota habis.
- Akun staf (lebih dari satu orang mengelola toko).
- Pendaftaran owner mandiri (sekarang manual, batasan MVP yang disengaja).
- Isian opsional "Link lokasi" di checkout; tombol "Buka Maps" kini mencari dari teks alamat.
- Tombol cepat "Batalkan pesanan" di kartu (kini lewat Ubah → Status pesanan → Batal).
- Bahasa yang lebih umum di luar F&B: "Menu" → "Produk", "porsi" → "pcs", contoh isian.
