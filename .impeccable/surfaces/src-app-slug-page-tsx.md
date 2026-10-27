---
version: 1
slug: "src-app-slug-page-tsx"
primary_target: "src/app/[slug]/page.tsx"
related_targets: ["src/app/[slug]/[poId]/page.tsx"]
---

# Halaman toko & menu PO (pemesan)

Scope: `/[slug]` (tanpa PO dibuka: PO sebelumnya; selain itu dialihkan ke menu PO) dan `/[slug]/[poId]` (menu PO, pilih tanggal, keranjang). Mode: Operate.
Pemesan datang dari bio IG / chat WA di HP, tanpa akun, ingin memesan secepat mengetik chat.
Sukses: tahu PO apa yang dibuka dan sampai kapan, memilih tanggal dan menu, lanjut ke checkout dalam satu layar gulir.
Kendala: identitas toko owner di depan (logo, nama, tema preset); atribusi bitbaki kecil di footer; jaringan lemah.
Unattended: user sedang pergi; arah diambil dari brief tanpa decision page; roll berjalan degraded tanpa challenger.

## Direction contract

THESIS: Halaman toko adalah pengumuman PO yang bisa langsung dipesan, seperti spanduk "PO DIBUKA" di depan warung: pita PO membawa nama PO, tanggal kirim, dan batas tutup, lalu menu di bawahnya dibaca seperti papan harga. Menolak default kategori: grid kartu produk membulat ala marketplace dengan hero foto.

OWN-WORLD: Satu keluarga huruf, Archivo; sumbu lebarnya menjalankan tugas spanduk: lebar sempit & tebal untuk judul PO, nama menu, dan harga; lebar normal untuk teks. Warna dari tema preset toko: bidang pita padat (warna "spanduk" tema) dengan huruf terbalik, dasar polos, tinta, satu aksen untuk aksi utama. Harga besar, angka tabular. Pita bersudut tegas, garis tipis antar baris menu, tanpa kartu, tanpa bayangan kecuali bar keranjang menempel.

STORY: Pemesan melihat toko siapa, PO apa yang dibuka dan sampai kapan; memilih tanggal kirim; menekan + pada menu; bar keranjang menunjukkan total; menekan Lanjut.

FIRST VIEWPORT: Baris kecil logo + nama toko. Di bawahnya pita PO selebar layar: judul PO huruf sempit kapital besar, satu baris "Kirim Sab, 25 Okt · Tutup Kam 20.00 WIB". Lalu chip tanggal yang bisa digeser (mode rentang). Lalu baris menu: nama sempit tebal, deskripsi, harga besar rata kanan, stepper − qty +. Bar bawah menempel: "3 item · Rp 285.000" dan tombol Lanjut (aksi utama).

FORM: Spanduk PO (pita pengumuman + papan harga), kandidat 6 dari 7 daftar sendiri. seed:aae418e5e4bd20ca. Signature move: pita PO dengan batas tutup; saat tutup, pita berganti "PO TUTUP" dengan aksi "Tanya owner via WhatsApp".

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
