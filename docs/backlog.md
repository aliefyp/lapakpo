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
   pemberitahuan. Brainstorming dimulai 27 Okt 2026 lalu ditunda; yang sudah disepakati:

   - **Saluran:** notifikasi push PWA ke HP/laptop owner (gratis, Web Push + VAPID, tanpa layanan
     pihak ketiga) ditambah penanda di dashboard lewat Supabase Realtime: papan PO bertambah sendiri,
     toast "Pesanan baru dari …", dan angka pesanan "Baru" di menu Pre Order. Di iPhone push hanya
     jalan bila Larisin dipasang ke layar utama (iOS 16.4+). WhatsApp Business API tidak dipilih
     (berbayar per pesan).
   - **Pemicu:** hanya pesanan baru dari link toko; pesanan manual tidak. Peringatan kuota hampir
     habis dan PO hampir tutup menyusul nanti di atas fondasi yang sama.
   - **Pengiriman:** dari aksi checkout di server (`placeOrder`) memakai `web-push`, dijalankan lewat
     `after()` sesudah pemesan dialihkan, jadi checkout tidak melambat dan pesanan tetap tercatat bila
     push gagal. Opsi trigger database → Supabase Edge Function tidak dipilih (infrastruktur lebih).
   - **Rancangan data (bagian 1, belum disetujui akhir):** tabel `push_subscriptions` (`user_id`,
     `store_id`, `endpoint` unik, `p256dh`, `auth`, `device_label`, `last_sent_at`), RLS milik owner;
     beberapa perangkat per owner; langganan 404/410 dihapus otomatis. Env `NEXT_PUBLIC_VAPID_PUBLIC_KEY`,
     `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`; tanpa env, push nonaktif diam-diam. Isi notifikasi
     "Pesanan baru #KODE" · nama · total · ringkasan item, membuka `/dashboard/po/<id>`, `tag` per
     pesanan. `create_order` perlu menandai pesanan yang benar-benar baru (bukan balasan idempoten)
     supaya push tidak dobel.
   - **Belum dibahas:** service worker dan cara owner mengaktifkan notifikasi (di mana, kapan
     diminta izin), panduan iPhone, Realtime + penanda jumlah, pengujian.
   - **Biaya:** praktis Rp 0 untuk pilot; Realtime termasuk paket Supabase (cek batas koneksi di
     halaman harga sebelum rilis).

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
