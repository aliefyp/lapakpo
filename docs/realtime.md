# Pesanan baru langsung di dashboard

Pelengkap push (lihat [notifikasi.md](./notifikasi.md)) untuk owner yang sedang membuka dashboard.
Disepakati 30 Okt 2026.

## Keputusan

- **Sumber:** Supabase Realtime "Postgres Changes", event `INSERT` pada `orders` dengan filter
  `store_id`. Tabel `orders` masuk publikasi `supabase_realtime` lewat migrasi. RLS berlaku, jadi
  owner hanya menerima pesanan tokonya.
- **Klien:** `OrderLive` (komponen tanpa tampilan) di kerangka dashboard memakai
  `createBrowserSupabase()`. Saat ada pesanan dari link toko: toast "Pesanan baru dari <nama>" dengan
  tombol Lihat, lalu `router.refresh()` agar papan PO, Dashboard, dan angka menu ikut diperbarui.
  Pesanan manual tidak memicu toast.
- **Angka "Baru":** jumlah pesanan berstatus `baru` di semua PO, ditampilkan di menu Pre Order
  (maksimal "99+"). Dihitung di server oleh layout; tidak ada kolom baru. Perubahan status dari
  perangkat lain tidak didengarkan: angka dibetulkan saat berikutnya halaman dimuat ulang.
- **Menyusul yang terlewat:** saat tab kembali terlihat (`visibilitychange`) dipanggil
  `router.refresh()` sekali, karena browser (terutama iPhone) menangguhkan WebSocket di latar.
- **Dobel dengan push:** owner yang membuka aplikasi bisa melihat toast dan notifikasi sekaligus;
  dibiarkan, karena iPhone mewajibkan setiap push menampilkan notifikasi.

## Pengujian

E2E: dengan dashboard terbuka, pesanan dibuat lewat `create_order` (seperti checkout); toast dan
angka menu muncul tanpa memuat ulang halaman. Itu membuktikan publikasi, RLS, dan langganan
sekaligus.

## Di luar cakupan

Mendengarkan `UPDATE` status, penanda "sudah dilihat", peringatan kuota hampir habis dan PO hampir
tutup.
