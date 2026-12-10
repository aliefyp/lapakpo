-- QRIS dinamis (docs/qris.md): isi teks QRIS statis toko, dibaca dari gambar QRIS yang diunggah.
-- Bukan rahasia (sama persis dengan isi gambar yang sudah publik), jadi aman di tabel stores.
alter table public.stores
  add column payment_qris_payload text
    check (payment_qris_payload is null or length(payment_qris_payload) between 20 and 1000);
