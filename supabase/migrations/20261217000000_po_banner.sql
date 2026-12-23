-- Gambar banner opsional per PO (poster/flyer owner), disimpan di bucket 'toko' seperti foto menu.
alter table public.pre_orders add column banner_path text;
