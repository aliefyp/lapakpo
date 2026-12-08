# Monetisasi (freemium)

Disepakati lewat brainstorming 31 Okt 2026. Tahap awal **semua fitur gratis**; tujuan akhirnya
pendapatan. Dokumen ini mencatat arah supaya fitur baru dibangun dengan batas paket sejak awal,
bukan dicabut dari pengguna gratis kemudian.

## Tahap

- **Paket sudah dibangun (8 Des 2026):** kolom `stores.plan` (`gratis`/`pro`) dan pembatasan di
  server; toko demo Pro. Rincian di [spec](./spec.md). Yang belum: penagihan dan halaman paket.
- **Diputuskan 8 Des 2026: tanpa masa awal.** Rilis publik langsung bersama paket Pro (kolom `plan`,
  penegakan batas, penagihan). Sampai rilis, pengguna nyata hanya satu toko pilot, jadi label PRO
  sekadar penanda calon fitur berbayar, tanpa keterangan "gratis selama masa awal". Butir di bawah
  yang menyebut masa awal tidak berlaku lagi.
- **Tahap sekarang: rilis, semua fitur gratis.** Tidak ada kolom `plan`, pencatatan pemakaian, atau
  batas paket di kode. Pengguna nyata baru satu, jadi tidak ada yang perlu dilindungi dari
  pencabutan fitur.
- **Setelah rilis:** fitur berbayar dibangun pelan-pelan. Kolom `plan` dan penegakan batas baru
  dibuat bersama fitur berbayar pertama.

## Keputusan

- **Model:** langganan **Gratis / Pro** per toko per bulan. Komisi per transaksi ditunda: pembayaran
  terjadi di luar aplikasi, jadi Lapak PO tidak melihat uangnya. Pengingat WhatsApp (ada biaya API
  per pesan) bisa jadi tambahan berbayar sesuai pakai, nanti.
- **Janji ke pengguna:** jangan menjanjikan "gratis selamanya" untuk fitur yang ditandai PRO.
- **Ukur pemakaian** (pesanan per toko per bulan, PO, fitur yang dipakai) sebelum menentukan batas
  paket; mulai saat fitur berbayar pertama dikerjakan.
- **Tidak ada batas jumlah pesanan** di awal: batas itu memotong toko di saat paling ramai.
- Atribusi bitbaki.com tetap wajib di semua paket sampai diputuskan lain. Melepasnya sebagai fitur
  Pro adalah keputusan terpisah.

## Gratis (tidak dicabut)

Katalog (menu, varian, add-on, kategori), PO, checkout pemesan, pesanan, daftar pelanggan, rekap
produksi, daftar antar, notifikasi push dan Realtime, info bayar dan QRIS, tema bawaan. Apa pun yang
membuat pemesan percaya pada toko (QRIS, info bayar, status pesanan) tidak masuk Pro.

## Calon Pro, urut pembangunan

1. **Beberapa PO dibuka bersamaan.** Gratis tetap satu PO dibuka (aturan itu sudah ada di database),
   jadi tidak ada yang dicabut. Batas gratis tentatif: **dua PO dibuka**, Pro tanpa batas; angka
   ditetapkan setelah ada data pemakaian.
2. **Ekspor Excel untuk pembukuan** (backlog 7). Sudah dibangun (8 Des 2026), khusus Pro. Daftar pelanggan sudah dibangun dan gratis
   (halaman Pelanggan, [pelanggan.md](./pelanggan.md)); hanya ekspornya yang calon Pro.
3. **Pembayaran lewat payment gateway, tahap 1:** owner menyambungkan akun gateway miliknya
   (Midtrans atau Xendit). Lapak PO membuat tagihan dan menerima webhook yang menandai pesanan
   Lunas; dana langsung ke owner, jadi Lapak PO tidak memegang uang. Opsional per toko, tidak
   menggantikan alur WhatsApp. Mulai bila pilot kerepotan mencocokkan transfer. Tahap 2 (gateway
   platform dengan komisi) hanya bila diminta.
4. Kode promo dan diskon otomatis; akun staf; batas per pemesan dan daftar tunggu; DP otomatis dan
   bukti transfer.
5. Lepas atribusi dan tema tambahan; pengingat WhatsApp berkredit.

## Laporan (diputuskan 7 Des 2026)

Halaman Laporan dibagi dua. Bagian dasar menopang arus kas toko, jadi gratis; analisis untuk
keputusan nilainya naik seiring besarnya usaha, jadi calon Pro.

- **Gratis:** kartu Laporan di dashboard; tab Ringkasan untuk rentang 1 bulan (omzet, pesanan,
  pelanggan, grafik); daftar Belum lunas.
- **Pro:** rentang 3, 6, dan 12 bulan beserta pembanding periode sebelumnya; laba kotor dan margin;
  tab Menu (laba per menu, kuota terjual, penanda Laris / Margin tipis / Kurang laku, add-on); tab
  Pelanggan (terloyal, perlu disapa lagi).
- **Sampai rilis:** semua bagian tetap bisa dipakai toko pilot; bagian Pro diberi label **PRO**.

## Ready stock

**Prioritas paling bawah.** Dipandang sebagai jenis PO yang lebih longgar (tanpa tanggal tutup,
tanggal kirim "dikonfirmasi lewat chat", kuota sebagai stok), bukan lini produk baru. Sebagian besar
kasusnya sudah tertutup oleh beberapa PO bersamaan (butir 1). Tambahkan tipe "stok siap" hanya bila
pilot meminta. Bukan alasan membayar, jadi tidak dijadikan fitur Pro.

## Yang dibutuhkan saat mulai menagih

Kolom `plan`, tabel langganan, penagihan (Midtrans atau Xendit, QRIS), penegakan batas di server,
halaman paket di Pengaturan Toko. Ini proyek tersendiri, dikerjakan setelah rilis.

## Urutan

1. Rilis dengan semua fitur gratis (tahap sekarang).
2. Setelah rilis: beberapa PO bersamaan, ekspor Excel, bersama kolom `plan`
   dan pencatatan pemakaian.
3. Pembayaran tahap 1, bila ada sinyal dari pilot.
4. Fitur Pro lain dan penagihan.
5. Ready stock, bila diminta.

## Pembayaran (diputuskan 8 Des 2026)

- **Tidak memakai payment gateway.** Pendaftaran (KYC) berat untuk UMKM rumahan, dana cair lebih
  lambat dan terpotong, pemesan terbiasa transfer langsung, dan alur DP/ongkir/pembatalan jadi rumit.
- **Tidak memakai cek mutasi otomatis (Moota dkk).** Biaya ± Rp 100.000 per rekening per bulan
  terlalu mahal untuk dibundel ke Pro, dan menyimpan akses internet banking owner berisiko.
- **Berikutnya: QRIS dinamis, gratis untuk semua paket.** QRIS statis toko diberi nominal tagihan
  (opsional kode unik beberapa rupiah supaya mudah dicocokkan di mutasi; ikut DP/sisa tagihan).
  Owner tetap menandai Lunas manual. Uji dulu dengan QRIS toko pilot di beberapa aplikasi
  (m-banking BCA/BRI/Mandiri, GoPay, OVO, DANA, ShopeePay) sebelum dirilis.
- **Isi Pro:** beberapa PO sekaligus, Laporan lengkap, ekspor Excel, nanti pengingat WhatsApp.
  Bentuk harga: satu harga yang jelas; hindari skema berlapis (langganan + kredit + potongan).

## Batas laporan (diputuskan 8 Des 2026)

- **Gratis:** semua angka untuk satu PO (tab Laporan di halaman PO), termasuk laba total dan laba
  per menu.
- **Pro:** analisis lintas PO (halaman Laporan: rentang 3/6/12 bulan, pembanding, laba dan margin,
  tab Menu dan Pelanggan) serta ekspor Excel.
