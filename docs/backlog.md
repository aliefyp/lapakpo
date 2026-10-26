# Larisin — Backlog sesudah MVP

Celah yang ditemukan saat meninjau apakah Larisin sudah menutup kasus pre-order secara umum (bukan
hanya F&B rumahan), 26 Okt 2026. Dikerjakan satu per satu, masing-masing di branch sendiri; mulai
dengan brainstorming seperti `docs/addons.md` sebelum membangun.

## Prioritas

1. **Varian wajib pilih (ukuran, warna, rasa).** Celah terbesar di luar F&B: tiap varian biasanya
   punya harga dan kuota sendiri. Sekarang hanya ada add-on opsional, jadi owner harus membuat menu
   terpisah per varian.
2. **Pemberitahuan pesanan baru ke owner.** Owner kini tahu ada pesanan karena pemesan menekan
   "Kirim ke WhatsApp owner"; bila pemesan menutup halaman, pesanan hanya ada di dashboard tanpa
   pemberitahuan. Mulai sederhana: penanda "pesanan baru" yang mencolok, lalu notifikasi PWA.
3. **Info bayar dan DP untuk pemesan.** Rekening/QRIS toko, aturan DP (mis. wajib 50%), dan
   unggah bukti transfer di halaman pesanan, supaya pemesan tidak menunggu balasan chat.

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
