-- Modal per porsi (HPP) menu dan add-on, plus salinannya di setiap baris pesanan untuk laba per PO.
-- Lihat docs/hpp.md. HPP sengaja tidak di products/addons: keduanya bisa dibaca publik.

create table public.product_costs (
  product_id uuid primary key references public.products (id) on delete cascade,
  hpp integer not null check (hpp between 0 and 1000000000),
  updated_at timestamptz not null default now()
);

create table public.addon_costs (
  addon_id uuid primary key references public.addons (id) on delete cascade,
  hpp integer not null check (hpp between 0 and 10000000),
  updated_at timestamptz not null default now()
);

create trigger product_costs_touch before update on public.product_costs
  for each row execute function public.touch_updated_at();
create trigger addon_costs_touch before update on public.addon_costs
  for each row execute function public.touch_updated_at();

alter table public.product_costs enable row level security;
alter table public.addon_costs enable row level security;

-- Hanya owner toko yang bisa melihat dan mengubah modalnya.
create policy "product_costs owner all" on public.product_costs
  for all to authenticated
  using (exists (select 1 from public.products p
                 where p.id = product_id and public.owns_store(p.store_id)))
  with check (exists (select 1 from public.products p
                      where p.id = product_id and public.owns_store(p.store_id)));
create policy "addon_costs owner all" on public.addon_costs
  for all to authenticated
  using (exists (select 1 from public.addons a
                 where a.id = addon_id and public.owns_store(a.store_id)))
  with check (exists (select 1 from public.addons a
                      where a.id = addon_id and public.owns_store(a.store_id)));

-- Salinan HPP menu per porsi saat baris dibuat. NULL = belum diisi saat itu.
alter table public.order_items
  add column hpp integer check (hpp >= 0);

-- Mengisi salinan HPP menu dan add-on yang belum ada. Security definer: pesanan dari pemesan
-- (create_order) tidak punya akses ke tabel biaya.
create function public.order_items_snapshot_hpp() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.hpp is null then
    select pc.hpp into new.hpp
      from public.po_items pi
      join public.product_costs pc on pc.product_id = pi.product_id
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

revoke execute on function public.order_items_snapshot_hpp() from public, anon, authenticated;

create trigger order_items_snapshot_hpp before insert on public.order_items
  for each row execute function public.order_items_snapshot_hpp();

-- Sama seperti 20261026000000, ditambah membawa salinan HPP baris lama.
create or replace function public.replace_order_items(p_order_id uuid, p_items jsonb)
returns void
language plpgsql security invoker set search_path = '' as $$
declare
  old_items jsonb;
  store uuid;
begin
  select store_id into store from public.orders where id = p_order_id;
  if not found then
    raise exception 'pesanan tidak ditemukan' using errcode = 'no_data_found';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'po_item_id', po_item_id, 'price', price, 'product_name', product_name,
           'addons', addons, 'hpp', hpp)), '[]'::jsonb)
    into old_items
    from public.order_items where order_id = p_order_id;

  -- Add-on yang belum pernah ada di menu ini pada pesanan ini harus masih tersedia.
  if exists (
    select 1
      from public.order_lines(p_items) l
      join public.po_items pi on pi.id = l.po_item_id
      cross join lateral unnest(l.addon_ids) aid
     where l.qty > 0
       and not exists (
         select 1 from jsonb_to_recordset(old_items) o(po_item_id uuid, addons jsonb)
           cross join lateral jsonb_array_elements(o.addons) oa
          where o.po_item_id = l.po_item_id and (oa ->> 'id')::uuid = aid)
       and not exists (
         select 1 from public.addons a
           join public.product_addons pa on pa.addon_id = a.id and pa.product_id = pi.product_id
          where a.id = aid and a.is_active and a.store_id = store)
  ) then
    raise exception 'add-on tidak tersedia untuk menu ini' using errcode = 'check_violation';
  end if;

  delete from public.order_items where order_id = p_order_id;

  insert into public.order_items (order_id, po_item_id, product_name, price, qty, addons, hpp)
  select p_order_id, pi.id,
         coalesce(o.product_name, p.name),
         coalesce(o.price, pi.price),
         l.qty,
         coalesce((
           select jsonb_agg(snap order by snap ->> 'name')
             from (
               select coalesce(
                        (select oa
                           from jsonb_to_recordset(old_items) oi(po_item_id uuid, addons jsonb)
                           cross join lateral jsonb_array_elements(oi.addons) oa
                          where oi.po_item_id = l.po_item_id and (oa ->> 'id')::uuid = aid
                          limit 1),
                        (select jsonb_build_object('id', a.id, 'name', a.name, 'price', a.price)
                           from public.addons a where a.id = aid)) as snap
                 from unnest(l.addon_ids) aid
             ) s
            where snap is not null), '[]'::jsonb),
         -- NULL: pemicu order_items_snapshot_hpp mengisi dari HPP saat ini.
         o.hpp
    from public.order_lines(p_items) l
    join public.po_items pi on pi.id = l.po_item_id
    join public.products p on p.id = pi.product_id
    left join lateral (
      select x.product_name, x.price, x.hpp
        from jsonb_to_recordset(old_items) x(po_item_id uuid, price integer, product_name text,
                                             hpp integer)
       where x.po_item_id = l.po_item_id
       limit 1
    ) o on true
   where l.qty > 0;
end;
$$;
