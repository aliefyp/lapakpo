-- Satu toko hanya boleh punya satu PO yang dibuka dalam satu waktu.

-- PO berstatus "dibuka" yang sudah lewat batas tutup dianggap selesai.
update public.pre_orders set status = 'closed' where status = 'open' and closes_at <= now();

-- Bila masih ada beberapa PO dibuka di satu toko, pertahankan yang paling cepat tutup.
update public.pre_orders po
   set status = 'closed'
 where po.status = 'open'
   and exists (
     select 1 from public.pre_orders other
      where other.store_id = po.store_id
        and other.status = 'open'
        and (other.closes_at, other.id) < (po.closes_at, po.id));

create unique index pre_orders_one_open_per_store
  on public.pre_orders (store_id) where status = 'open';

-- Membuka PO otomatis menutup PO lain yang sudah lewat batas tutup. PO lain yang masih menerima
-- pesanan tetap menghalangi lewat indeks unik di atas.
create function public.pre_order_close_expired() returns trigger
language plpgsql as $$
begin
  update public.pre_orders
     set status = 'closed'
   where store_id = new.store_id
     and status = 'open'
     and id <> new.id
     and closes_at <= now();
  return new;
end;
$$;
create trigger pre_orders_close_expired
  before insert or update of status on public.pre_orders
  for each row when (new.status = 'open')
  execute function public.pre_order_close_expired();
