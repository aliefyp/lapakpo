-- Add-on menu: tambahan opsional (mis. Mentai +Rp 5.000) milik toko, dipasang ke menu mana saja.
-- Ikut otomatis ke PO bersama menunya, tanpa kuota. Pesanan menyimpan salinan add-on yang dipilih
-- per baris di order_items.addons, seperti product_name dan price. Lihat docs/addons.md.

create table public.addons (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  price integer not null default 0 check (price >= 0),
  is_active boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now()
);
create index on public.addons (store_id);

create table public.product_addons (
  product_id uuid not null references public.products (id) on delete cascade,
  addon_id uuid not null references public.addons (id) on delete cascade,
  primary key (product_id, addon_id)
);
create index on public.product_addons (addon_id);

-- Menu dan add-on harus dari toko yang sama.
create or replace function public.check_product_addon_store() returns trigger
language plpgsql as $$
begin
  if not exists (
    select 1 from public.products p join public.addons a on a.store_id = p.store_id
     where p.id = new.product_id and a.id = new.addon_id
  ) then
    raise exception 'add-on bukan milik toko menu ini' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger product_addons_check_store before insert or update on public.product_addons
  for each row execute function public.check_product_addon_store();

alter table public.addons enable row level security;
alter table public.product_addons enable row level security;

-- Pemesan hanya melihat add-on aktif; owner melihat dan mengelola semuanya.
create policy "addons public read" on public.addons
  for select using (is_active or public.owns_store(store_id));
create policy "addons owner write" on public.addons
  for all to authenticated
  using (public.owns_store(store_id)) with check (public.owns_store(store_id));

create policy "product_addons public read" on public.product_addons
  for select using (true);
create policy "product_addons owner write" on public.product_addons
  for all to authenticated
  using (exists (select 1 from public.products p
                 where p.id = product_id and public.owns_store(p.store_id)))
  with check (exists (select 1 from public.products p
                      where p.id = product_id and public.owns_store(p.store_id)));

-- -------------------------------------------------------- order_items

-- Salinan add-on yang dipilih: [{ "id": uuid, "name": text, "price": int }].
alter table public.order_items
  add column addons jsonb not null default '[]'::jsonb
  check (jsonb_typeof(addons) = 'array');

-- Jumlah harga add-on satu porsi.
create or replace function public.addons_price(p_addons jsonb) returns integer
language sql immutable set search_path = '' as $$
  select coalesce(sum((a ->> 'price')::integer), 0)::integer
    from jsonb_array_elements(coalesce(p_addons, '[]'::jsonb)) a;
$$;

-- Subtotal = Σ (harga menu + add-on) × qty.
create or replace function public.recalc_order_subtotal() returns trigger
language plpgsql as $$
declare
  target uuid := coalesce(new.order_id, old.order_id);
begin
  update public.orders
     set subtotal = coalesce(
       (select sum((price + public.addons_price(addons)) * qty)
          from public.order_items where order_id = target), 0)
   where id = target;
  if tg_op = 'UPDATE' and new.order_id is distinct from old.order_id then
    update public.orders
       set subtotal = coalesce(
         (select sum((price + public.addons_price(addons)) * qty)
            from public.order_items where order_id = old.order_id), 0)
     where id = old.order_id;
  end if;
  return null;
end;
$$;

-- Baris pesanan dari p_items: [{ po_item_id, qty, addon_ids? }]. Baris dengan menu dan
-- kumpulan add-on yang sama digabung; urutan add-on tidak berpengaruh.
create or replace function public.order_lines(p_items jsonb)
returns table (po_item_id uuid, qty integer, addon_ids uuid[])
language sql immutable set search_path = '' as $$
  select s.po_item_id, sum(s.qty)::integer, s.addon_ids
    from (
      select (e ->> 'po_item_id')::uuid as po_item_id,
             (e ->> 'qty')::integer as qty,
             coalesce((select array_agg(distinct x::uuid order by x::uuid)
                         from jsonb_array_elements_text(
                           case jsonb_typeof(e -> 'addon_ids')
                             when 'array' then e -> 'addon_ids' else '[]'::jsonb end) x),
                      '{}'::uuid[]) as addon_ids
        from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) e
    ) s
   group by s.po_item_id, s.addon_ids;
$$;

-- ------------------------------------------------------- create_order

-- Sama seperti sebelumnya, ditambah add-on per baris. Error baru:
--   { ok: false, error: 'addon_unavailable',
--     items: [{ po_item_id, product_name, addon_id, addon_name }] }
-- bila add-on dinonaktifkan atau dilepas dari menunya sejak halaman dibuka.
create or replace function public.create_order(
  p_pre_order_id uuid,
  p_customer_name text,
  p_customer_wa text,
  p_fulfillment public.fulfillment,
  p_address text,
  p_address_note text,
  p_time_note text,
  p_notes text,
  p_items jsonb,           -- [{ "po_item_id": uuid, "qty": int, "addon_ids": [uuid] }]
  p_idempotency_key uuid
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  po public.pre_orders;
  existing public.orders;
  new_order public.orders;
  short jsonb := '[]'::jsonb;
  missing jsonb;
  req record;
  req_lines jsonb;
  req_items jsonb;
begin
  if p_idempotency_key is not null then
    select * into existing from public.orders where idempotency_key = p_idempotency_key;
    if found then
      return jsonb_build_object('ok', true, 'order_id', existing.id,
                                'code', existing.code, 'access_token', existing.access_token);
    end if;
  end if;

  select * into po from public.pre_orders where id = p_pre_order_id for share;
  if not found or po.status = 'draft' then
    return jsonb_build_object('ok', false, 'error', 'po_not_found');
  end if;
  if po.status <> 'open' or now() >= po.closes_at then
    return jsonb_build_object('ok', false, 'error', 'po_closed');
  end if;

  if (p_fulfillment = 'pickup' and not po.allow_pickup)
     or (p_fulfillment = 'delivery' and not po.allow_delivery) then
    return jsonb_build_object('ok', false, 'error', 'fulfillment_not_allowed');
  end if;
  if p_fulfillment = 'delivery' and coalesce(btrim(p_address), '') = '' then
    return jsonb_build_object('ok', false, 'error', 'address_required');
  end if;

  begin
    select coalesce(jsonb_agg(jsonb_build_object(
             'po_item_id', l.po_item_id, 'qty', l.qty, 'addon_ids', to_jsonb(l.addon_ids))),
             '[]'::jsonb)
      into req_lines
      from public.order_lines(p_items) l;
    -- Kuota dihitung per menu, lintas baris dengan add-on berbeda.
    select coalesce(jsonb_agg(jsonb_build_object('po_item_id', g.po_item_id, 'qty', g.qty)),
                    '[]'::jsonb)
      into req_items
      from (select l.po_item_id, sum(l.qty)::integer as qty
              from jsonb_to_recordset(req_lines) l(po_item_id uuid, qty integer)
             group by 1) g;
  exception when others then
    return jsonb_build_object('ok', false, 'error', 'invalid_items');
  end;

  if jsonb_array_length(req_items) = 0
     or exists (select 1 from jsonb_to_recordset(req_lines) r(po_item_id uuid, qty integer)
                 where r.po_item_id is null or r.qty is null or r.qty <= 0 or r.qty > 999)
     or exists (select 1 from jsonb_to_recordset(req_items) r(po_item_id uuid, qty integer)
                 where r.qty > 999
                    or not exists (select 1 from public.po_items pi
                                    where pi.id = r.po_item_id and pi.pre_order_id = po.id)) then
    return jsonb_build_object('ok', false, 'error', 'invalid_items');
  end if;

  -- Add-on harus ada di toko ini, masih aktif, dan masih terpasang ke menunya.
  if exists (
    select 1
      from jsonb_to_recordset(req_lines) r(po_item_id uuid, qty integer, addon_ids uuid[])
      cross join lateral unnest(r.addon_ids) aid
      left join public.addons a on a.id = aid and a.store_id = po.store_id
     where a.id is null
  ) then
    return jsonb_build_object('ok', false, 'error', 'invalid_items');
  end if;
  select coalesce(jsonb_agg(distinct jsonb_build_object(
           'po_item_id', r.po_item_id, 'product_name', p.name,
           'addon_id', a.id, 'addon_name', a.name)), '[]'::jsonb)
    into missing
    from jsonb_to_recordset(req_lines) r(po_item_id uuid, qty integer, addon_ids uuid[])
    join public.po_items pi on pi.id = r.po_item_id
    join public.products p on p.id = pi.product_id
    cross join lateral unnest(r.addon_ids) aid
    join public.addons a on a.id = aid
   where not a.is_active
      or not exists (select 1 from public.product_addons pa
                      where pa.product_id = pi.product_id and pa.addon_id = aid);
  if jsonb_array_length(missing) > 0 then
    return jsonb_build_object('ok', false, 'error', 'addon_unavailable', 'items', missing);
  end if;

  -- Kunci baris menu (urut id agar tidak deadlock) sebelum menghitung kuota.
  perform 1 from public.po_items
   where id in (select r.po_item_id from jsonb_to_recordset(req_items) r(po_item_id uuid, qty integer))
   order by id
   for update;

  for req in
    select r.po_item_id, r.qty, pi.quota, p.name as product_name, coalesce(u.used, 0) as used
      from jsonb_to_recordset(req_items) r(po_item_id uuid, qty integer)
      join public.po_items pi on pi.id = r.po_item_id
      join public.products p on p.id = pi.product_id
      left join public.po_item_usage(po.id) u on u.po_item_id = r.po_item_id
  loop
    if req.quota is not null and req.used + req.qty > req.quota then
      short := short || jsonb_build_object(
        'po_item_id', req.po_item_id,
        'product_name', req.product_name,
        'remaining', greatest(req.quota - req.used, 0));
    end if;
  end loop;
  if jsonb_array_length(short) > 0 then
    return jsonb_build_object('ok', false, 'error', 'quota_exceeded', 'items', short);
  end if;

  begin
    insert into public.orders (
      store_id, pre_order_id, customer_name, customer_wa, fulfillment, address, address_note,
      delivery_date, time_note, notes, source, idempotency_key
    ) values (
      po.store_id, po.id, btrim(p_customer_name), p_customer_wa, p_fulfillment,
      case when p_fulfillment = 'delivery' then btrim(p_address) end,
      case when p_fulfillment = 'delivery' then nullif(btrim(p_address_note), '') end,
      po.delivery_date, nullif(btrim(p_time_note), ''), nullif(btrim(p_notes), ''),
      'link', p_idempotency_key
    ) returning * into new_order;
  exception when unique_violation then
    -- Checkout yang sama terkirim dua kali bersamaan: kembalikan pesanan yang sudah ada.
    select * into existing from public.orders where idempotency_key = p_idempotency_key;
    if not found then
      raise;
    end if;
    return jsonb_build_object('ok', true, 'order_id', existing.id,
                              'code', existing.code, 'access_token', existing.access_token);
  end;

  -- Nama dan harga menu serta add-on selalu dari database, bukan dari kiriman pemesan.
  insert into public.order_items (order_id, po_item_id, product_name, price, qty, addons)
  select new_order.id, r.po_item_id, p.name, pi.price, r.qty,
         coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'name', a.name, 'price', a.price)
                                    order by a.sort, a.name)
                     from public.addons a where a.id = any (r.addon_ids)), '[]'::jsonb)
    from jsonb_to_recordset(req_lines) r(po_item_id uuid, qty integer, addon_ids uuid[])
    join public.po_items pi on pi.id = r.po_item_id
    join public.products p on p.id = pi.product_id;

  return jsonb_build_object('ok', true, 'order_id', new_order.id,
                            'code', new_order.code, 'access_token', new_order.access_token);
end;
$$;

-- ------------------------------------------------- replace_order_items

-- Isi pesanan oleh owner: [{ po_item_id, qty, addon_ids? }]. Nama dan harga yang sudah tercatat
-- di pesanan dipertahankan (menu maupun add-on), supaya mengubah jumlah tidak mengubah harga lama.
-- Add-on baru harus aktif dan terpasang ke menunya; add-on lama yang kini nonaktif tetap boleh.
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
           'addons', addons)), '[]'::jsonb)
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

  insert into public.order_items (order_id, po_item_id, product_name, price, qty, addons)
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
            where snap is not null), '[]'::jsonb)
    from public.order_lines(p_items) l
    join public.po_items pi on pi.id = l.po_item_id
    join public.products p on p.id = pi.product_id
    left join lateral (
      select x.product_name, x.price
        from jsonb_to_recordset(old_items) x(po_item_id uuid, price integer, product_name text)
       where x.po_item_id = l.po_item_id
       limit 1
    ) o on true
   where l.qty > 0;
end;
$$;
