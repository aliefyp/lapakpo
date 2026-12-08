-- Paket toko: Gratis atau Pro. Menggantikan izin `multi_po`; Pro membuka beberapa PO sekaligus,
-- laporan lengkap, dan ekspor Excel (dibatasi di aplikasi). Lihat docs/monetisasi.md.

create type public.store_plan as enum ('gratis', 'pro');

alter table public.stores
  add column plan public.store_plan not null default 'gratis';

-- Toko yang sudah diizinkan banyak PO menjadi Pro; toko demo juga Pro (untuk peragaan).
update public.stores set plan = 'pro' where multi_po or slug = 'dapur-demo';

-- Hanya pemilik proyek (role postgres / service_role) yang boleh mengubah paket. Owner punya
-- policy update sendiri di stores, jadi tanpa penjaga ini owner bisa menjadikan tokonya Pro.
create function public.stores_guard_plan() returns trigger
language plpgsql as $$
begin
  if (tg_op = 'INSERT' and new.plan <> 'gratis')
     or (tg_op = 'UPDATE' and new.plan is distinct from old.plan) then
    if current_user in ('anon', 'authenticated') then
      raise exception 'Paket toko hanya bisa diubah pemilik Larisin'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;
create trigger stores_guard_plan
  before insert or update of plan on public.stores
  for each row execute function public.stores_guard_plan();

-- Satu PO dibuka untuk toko Gratis; Pro boleh banyak.
create or replace function public.pre_order_one_open_check() returns trigger
language plpgsql as $$
declare
  store_plan public.store_plan;
begin
  select s.plan into store_plan
    from public.stores s
   where s.id = new.store_id
     for update;
  if store_plan = 'pro' then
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

drop trigger stores_guard_multi_po on public.stores;
drop function public.stores_guard_multi_po();
alter table public.stores drop column multi_po;
