-- HPP per PO (docs/hpp.md): harga bahan naik-turun, jadi modal per porsi bisa diatur per menu di
-- tiap PO. Tidak diisi = ikut HPP menu. Tabel terpisah karena po_items bisa dibaca publik.

create table public.po_item_costs (
  po_item_id uuid primary key references public.po_items (id) on delete cascade,
  hpp integer not null check (hpp between 0 and 1000000000),
  updated_at timestamptz not null default now()
);

create trigger po_item_costs_touch before update on public.po_item_costs
  for each row execute function public.touch_updated_at();

alter table public.po_item_costs enable row level security;

create policy "po_item_costs owner all" on public.po_item_costs
  for all to authenticated
  using (exists (select 1 from public.po_items pi
                   join public.pre_orders po on po.id = pi.pre_order_id
                  where pi.id = po_item_id and public.owns_store(po.store_id)))
  with check (exists (select 1 from public.po_items pi
                        join public.pre_orders po on po.id = pi.pre_order_id
                       where pi.id = po_item_id and public.owns_store(po.store_id)));

-- HPP PO berlaku untuk semua pesanan PO itu, termasuk yang sudah masuk. Bila dikosongkan lagi,
-- baris pesanan kembali ke HPP menu saat ini.
create function public.po_item_costs_apply() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    update public.order_items oi
       set hpp = (select pc.hpp from public.po_items pi
                    join public.product_costs pc on pc.product_id = pi.product_id
                   where pi.id = old.po_item_id)
     where oi.po_item_id = old.po_item_id;
    return old;
  end if;
  update public.order_items
     set hpp = new.hpp
   where po_item_id = new.po_item_id and hpp is distinct from new.hpp;
  return new;
end;
$$;
revoke execute on function public.po_item_costs_apply() from public, anon, authenticated;
create trigger po_item_costs_apply after insert or update of hpp or delete on public.po_item_costs
  for each row execute function public.po_item_costs_apply();

-- Pesanan baru: HPP PO dulu, lalu HPP menu.
create or replace function public.order_items_snapshot_hpp() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.hpp is null then
    select coalesce(c.hpp, pc.hpp) into new.hpp
      from public.po_items pi
      left join public.po_item_costs c on c.po_item_id = pi.id
      left join public.product_costs pc on pc.product_id = pi.product_id
     where pi.id = new.po_item_id;
  end if;

  if jsonb_typeof(new.addons) = 'array' and jsonb_array_length(new.addons) > 0 then
    select coalesce(jsonb_agg(
             case when a ? 'hpp' then a
                  -- Tanpa HPP: kunci tidak ditambahkan (belum diisi), sama seperti salinan lama.
                  else a || jsonb_strip_nulls(jsonb_build_object('hpp',
                         (select ac.hpp from public.addon_costs ac
                           where ac.addon_id = (a ->> 'id')::uuid)))
             end order by ord), '[]'::jsonb)
      into new.addons
      from jsonb_array_elements(new.addons) with ordinality t(a, ord);
  end if;
  return new;
end;
$$;

-- Sama seperti 20261024000000, ditambah HPP per PO. Item tanpa kunci `hpp` tidak mengubah HPP-nya.
create or replace function public.save_po_items(p_pre_order_id uuid, p_items jsonb)
returns void
language plpgsql security invoker set search_path = '' as $$
declare
  blocked text;
begin
  if not exists (select 1 from public.pre_orders where id = p_pre_order_id) then
    raise exception 'PO tidak ditemukan' using errcode = 'no_data_found';
  end if;

  select string_agg(p.name, ', ') into blocked
    from public.po_items pi
    join public.products p on p.id = pi.product_id
   where pi.pre_order_id = p_pre_order_id
     and pi.product_id not in (
       select (e ->> 'product_id')::uuid from jsonb_array_elements(p_items) e)
     and exists (select 1 from public.order_items oi where oi.po_item_id = pi.id);
  if blocked is not null then
    raise exception 'Menu sudah dipesan, tidak bisa dihapus dari PO: %', blocked
      using errcode = 'check_violation';
  end if;

  delete from public.po_items
   where pre_order_id = p_pre_order_id
     and product_id not in (
       select (e ->> 'product_id')::uuid from jsonb_array_elements(p_items) e);

  insert into public.po_items (pre_order_id, product_id, price, quota, sort)
  select p_pre_order_id, r.product_id, r.price, nullif(r.quota, 0), r.sort
    from jsonb_to_recordset(p_items) r(product_id uuid, price integer, quota integer, sort integer)
  on conflict (pre_order_id, product_id) do update
     set price = excluded.price,
         quota = excluded.quota,
         sort = excluded.sort;

  delete from public.po_item_costs c
   using public.po_items pi, jsonb_array_elements(p_items) e
   where c.po_item_id = pi.id
     and pi.pre_order_id = p_pre_order_id
     and pi.product_id = (e ->> 'product_id')::uuid
     and e ? 'hpp' and e ->> 'hpp' is null;

  insert into public.po_item_costs (po_item_id, hpp)
  select pi.id, (e ->> 'hpp')::integer
    from jsonb_array_elements(p_items) e
    join public.po_items pi
      on pi.pre_order_id = p_pre_order_id and pi.product_id = (e ->> 'product_id')::uuid
   where e ->> 'hpp' is not null
  on conflict (po_item_id) do update
     set hpp = excluded.hpp
   where public.po_item_costs.hpp is distinct from excluded.hpp;
end;
$$;
