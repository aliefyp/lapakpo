---
version: 1
slug: "src-app-dashboard-page-tsx"
primary_target: "src/app/dashboard/page.tsx"
related_targets: ["src/app/masuk/page.tsx"]
---

# Dashboard owner: Pesanan

Scope: `/dashboard` (pesanan per tanggal kirim), `/masuk` (login owner). Mode: Operate.
Owner UMKM (melek teknologi campuran) membuka dari HP di sela kerja dapur, sering sekali tap.
Tugas: lihat pesanan untuk tanggal kirim terdekat, majukan status, rekap produksi, daftar antar/ambil, salin teks ke WA.
Kendala: tab Daftar / Rekap produksi / Antar & ambil ditetapkan spesifikasi (docs/spec.md) dan disetujui user; dashboard memakai palet netral Larisin (:root), bukan tema toko; atribusi bitbaki di footer.
Unattended: user sedang pergi; roll surface berjalan degraded; struktur diambil tanpa decision page.

## Direction contract

THESIS: Dashboard adalah papan kerja dapur untuk satu tanggal kirim: pita tanggal di atas memberi angka hari itu, lalu pesanan dikelompokkan per status seperti kolom papan tugas sehingga owner tinggal memajukan kartu. Menolak default kategori: tabel admin lebar dengan sidebar dan grafik.

OWN-WORLD: Sistem DESIGN.md (Archivo dengan sumbu lebar, pita bersudut tegas, harga tabular, satu aksen untuk aksi utama) dengan token netral :root: dasar off-white dingin, tinta biru tua, pita biru tua. Status punya warna peran hanya di titik status, bukan di seluruh kartu.

STORY: Owner membuka dashboard, langsung melihat tanggal kirim terdekat dan jumlahnya; memajukan status pesanan baru; membuka Rekap untuk tahu berapa yang harus dibuat; membuka Antar & ambil lalu menyalin daftar ke kurir.

FIRST VIEWPORT: Baris nama toko + keluar. Chip tanggal kirim yang bisa digeser dan pilihan PO. Pita tanggal selebar layar: tanggal huruf sempit kapital besar, ringkasan "12 pesanan · 8 antar · 4 ambil · Rp 1.240.000". Kontrol segmen tiga tab. Di bawahnya grup status (Baru dulu) berisi kartu pesanan: kode, nama, ringkasan item, total, cara terima, status bayar, tombol maju status (aksi utama) dan chat WA.

FORM: Kolom status (papan tugas) di dalam tab yang ditetapkan spesifikasi; ditumpuk vertikal di HP, berjajar di layar lebar. Dealt lead 4 dari 7 struktur sendiri. seed:0965408bea75d294 (surface roll, degraded).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
