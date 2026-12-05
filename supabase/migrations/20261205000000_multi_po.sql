-- Beberapa PO dibuka bersamaan, hanya untuk toko yang diizinkan (whitelist atau paket berbayar).
-- Toko lain tetap paling banyak satu PO yang dibuka.

alter table public.stores
  add column multi_po boolean not null default false;

-- Hanya pemilik proyek (role postgres / service_role) yang boleh mengubah izin ini. Owner punya
-- policy update sendiri di stores, jadi tanpa penjaga ini owner bisa mengaktifkannya sendiri.
create function public.stores_guard_multi_po() returns trigger
language plpgsql as $$
begin
  if (tg_op = 'INSERT' and new.multi_po)
     or (tg_op = 'UPDATE' and new.multi_po is distinct from old.multi_po) then
    if current_user in ('anon', 'authenticated') then
      raise exception 'Izin banyak PO hanya bisa diubah pemilik Larisin'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;
create trigger stores_guard_multi_po
  before insert or update of multi_po on public.stores
  for each row execute function public.stores_guard_multi_po();

-- Indeks unik lama digantikan pengecekan di trigger, karena aturannya bergantung pada toko.
drop index public.pre_orders_one_open_per_store;

-- Dijalankan setelah pre_orders_close_expired (urutan trigger BEFORE mengikuti nama), sehingga PO
-- yang sudah lewat batas tutup tidak dihitung. Kunci baris toko membuat dua pembukaan bersamaan
-- berurutan.
create function public.pre_order_one_open_check() returns trigger
language plpgsql as $$
declare
  allow_many boolean;
begin
  select s.multi_po into allow_many
    from public.stores s
   where s.id = new.store_id
     for update;
  if allow_many then
    return new;
  end if;
  if exists (
    select 1 from public.pre_orders
     where store_id = new.store_id
       and status = 'open'
       and id <> new.id
  ) then
    -- 23505 supaya pesan konflik yang sudah ada di form PO tetap dipakai.
    raise exception 'Satu toko hanya boleh membuka satu PO'
      using errcode = '23505';
  end if;
  return new;
end;
$$;
create trigger pre_orders_one_open_check
  before insert or update of status on public.pre_orders
  for each row when (new.status = 'open')
  execute function public.pre_order_one_open_check();
