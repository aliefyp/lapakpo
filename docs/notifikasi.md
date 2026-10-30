# Notifikasi pesanan baru

Push ke HP owner saat ada pesanan baru dari link toko. Disepakati lewat brainstorming 30 Okt 2026.
Penanda langsung di dashboard (Supabase Realtime: toast, papan bertambah sendiri, angka "Baru")
dikerjakan di PR berikutnya.

## Keputusan

- **Saluran:** Web Push (VAPID) lewat paket `web-push`; gratis, tanpa layanan pihak ketiga. Di iPhone
  hanya jalan bila Larisin dipasang ke layar utama (iOS 16.4+). WhatsApp Business API tidak dipilih
  (berbayar per pesan).
- **Pemicu:** hanya pesanan baru dari link toko; pesanan manual tidak.
- **Pengiriman:** dari `placeOrder` lewat `after()` sesudah pesanan tersimpan, sebelum pemesan
  dialihkan. Checkout tidak melambat, dan pesanan tetap tercatat bila push gagal.
- **Tanpa perubahan `create_order`:** balasan idempoten tidak ditandai khusus. Setiap notifikasi
  memakai `tag` = kode pesanan, jadi push kedua untuk pesanan yang sama menggantikan yang pertama di
  HP, tidak menumpuk.
- **Tanpa env VAPID:** fitur mati diam-diam (kartu aktivasi tidak tampil, tidak ada yang dikirim).

## Data

`push_subscriptions` (`id`, `store_id`, `user_id`, `endpoint` unik, `p256dh`, `auth`,
`device_label`, `created_at`). RLS: owner toko hanya melihat, menambah, dan menghapus miliknya;
anon tidak bisa apa-apa. Pengiriman memakai admin client. Beberapa perangkat per owner, maksimal 10
per toko. Langganan yang dijawab 404/410 dihapus otomatis.

Env: `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (`mailto:`). Kunci dibuat
sekali (`npx web-push generate-vapid-keys`); bila diganti, semua langganan tidak berlaku dan owner
harus mengaktifkan ulang.

## Isi notifikasi

Judul `Pesanan baru #KODE`; isi `Nama · Rp 120.000 · 2× Risoles Mayo, 1× Bolu` (dipotong bila
panjang); `tag` = kode pesanan; membuka `/dashboard/po/<id>`.

## Service worker

`public/sw.js`, tanpa cache dan tanpa mode offline: hanya `push` (tampilkan notifikasi) dan
`notificationclick` (fokuskan tab dashboard yang ada atau buka yang baru). Didaftarkan hanya saat
owner menekan tombol aktivasi.

## Owner

- **Dashboard:** kartu "Aktifkan notifikasi pesanan baru" di atas "Perlu ditangani". Izin browser
  diminta saat tombol ditekan, bukan otomatis.

  | Kondisi                                       | Tampilan                          |
  | --------------------------------------------- | --------------------------------- |
  | Browser tidak mendukung push, atau env kosong | Kartu tidak tampil                |
  | iPhone/iPad belum dipasang ke layar utama     | Panduan 3 langkah                 |
  | Siap                                          | Tombol **Aktifkan notifikasi**    |
  | Izin ditolak                                  | Cara membuka blokir, tanpa tombol |
  | Sudah aktif di perangkat ini                  | Kartu hilang                      |

  Tombol **Nanti** menyembunyikan kartu (`localStorage`, per perangkat).

- **Toko:** bagian "Notifikasi": status perangkat ini, **Matikan**, **Kirim tes**, dan daftar
  perangkat lain dengan **Hapus**. Label perangkat dari user agent ("Chrome di Android").

## Error

Kirim gagal dicatat (`console.error`), tidak diulang, tidak memengaruhi pemesan; tiap kirim dibatasi
5 detik dan paralel. Isi pesan dipotong jauh di bawah 4 KB. Aksi simpan langganan: wajib owner,
`endpoint` harus `https`, maksimal 10 perangkat.

## Pengujian

Unit: teks notifikasi, label perangkat, pengirim dengan pengirim palsu (410 menghapus, error lain
tidak melempar, tanpa env tidak mengirim). DB: RLS `push_subscriptions`. E2E: kartu dan aktivasi
dengan `PushManager.subscribe` yang di-stub, Matikan dan Hapus. Manual setelah deploy: notifikasi
sungguhan di Android dan iPhone (Chromium headless tidak punya layanan push).

## Di luar cakupan

Realtime di dashboard, peringatan kuota hampir habis, PO hampir tutup, jam tenang.
