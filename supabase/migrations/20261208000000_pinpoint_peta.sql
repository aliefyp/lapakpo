-- Pinpoint peta: titik lokasi (lat/lng) untuk alamat ambil toko/PO, alamat antar pesanan, dan
-- alamat pelanggan. Opsional di mana pun; alamat teks tetap jadi acuan utama.

-- Titik lengkap (keduanya terisi, dalam rentang) atau kosong sama sekali.
create function public.valid_point(lat double precision, lng double precision) returns boolean
language sql immutable set search_path = '' as $$
  select (lat is null and lng is null)
      or (lat is not null and lng is not null
          and lat between -90 and 90 and lng between -180 and 180);
$$;

alter table public.stores
  add column pickup_lat double precision,
  add column pickup_lng double precision,
  add constraint stores_pickup_point check (public.valid_point(pickup_lat, pickup_lng));
alter table public.pre_orders
  add column pickup_lat double precision,
  add column pickup_lng double precision,
  add constraint pre_orders_pickup_point check (public.valid_point(pickup_lat, pickup_lng));
alter table public.orders
  add column address_lat double precision,
  add column address_lng double precision,
  add constraint orders_address_point check (public.valid_point(address_lat, address_lng));
alter table public.customers
  add column address_lat double precision,
  add column address_lng double precision,
  add constraint customers_address_point check (public.valid_point(address_lat, address_lng));

-- Titik ikut alamatnya: alamat pelanggan yang masih kosong diisi beserta titiknya; alamat yang sama
-- tanpa titik mendapat titik dari pesanan. Hasil edit owner tetap menang.
create or replace function public.sync_customer_from_order() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.customers as c (
    store_id, wa, name, fulfillment, address, address_note, address_lat, address_lng
  )
  values (new.store_id, new.customer_wa, new.customer_name, new.fulfillment,
          new.address, new.address_note, new.address_lat, new.address_lng)
  on conflict (store_id, wa) do update set
    fulfillment = excluded.fulfillment,
    address = case when btrim(coalesce(c.address, '')) = '' then excluded.address else c.address end,
    address_note = case
      when btrim(coalesce(c.address_note, '')) = '' then excluded.address_note
      else c.address_note
    end,
    address_lat = case
      when excluded.address_lat is not null and (
        btrim(coalesce(c.address, '')) = ''
        or (c.address_lat is null and btrim(c.address) = btrim(coalesce(excluded.address, '')))
      ) then excluded.address_lat
      else c.address_lat
    end,
    address_lng = case
      when excluded.address_lat is not null and (
        btrim(coalesce(c.address, '')) = ''
        or (c.address_lat is null and btrim(c.address) = btrim(coalesce(excluded.address, '')))
      ) then excluded.address_lng
      else c.address_lng
    end;
  return new;
end;
$$;
revoke execute on function public.sync_customer_from_order() from public, anon, authenticated;

create or replace view public.customer_summaries with (security_invoker = true) as
select c.id, c.store_id, c.wa, c.name, c.fulfillment, c.address, c.address_note, c.notes,
       c.created_at, c.updated_at,
       s.order_count::int as order_count, s.last_order_at,
       c.address_lat, c.address_lng
  from public.customers c
  left join lateral (
    select count(*) as order_count, max(o.created_at) as last_order_at
      from public.orders o
     where o.store_id = c.store_id and o.customer_wa = c.wa and o.status <> 'batal'
  ) s on true;
revoke all on public.customer_summaries from anon;

drop function public.create_order(
  uuid, text, text, public.fulfillment, text, text, text, text, jsonb, uuid, date
);

-- Sama seperti 20261207000000, ditambah titik lokasi alamat antar (opsional, hanya untuk diantar).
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
  p_idempotency_key uuid,
  p_delivery_date date default null,
  p_address_lat double precision default null,
  p_address_lng double precision default null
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
  chosen_date date;
  local_today date;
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
  if (p_address_lat is null) <> (p_address_lng is null)
     or not public.valid_point(p_address_lat, p_address_lng) then
    return jsonb_build_object('ok', false, 'error', 'invalid_point');
  end if;

  -- PO satu tanggal: tanggalnya otomatis. PO beberapa tanggal: pemesan wajib memilih salah satu
  -- yang belum lewat di zona waktu toko.
  if cardinality(po.delivery_dates) = 1 then
    chosen_date := po.delivery_date;
  elsif p_delivery_date is null then
    return jsonb_build_object('ok', false, 'error', 'date_required');
  else
    select (now() at time zone s.timezone)::date into local_today
      from public.stores s where s.id = po.store_id;
    if not (p_delivery_date = any (po.delivery_dates)) or p_delivery_date < local_today then
      return jsonb_build_object('ok', false, 'error', 'date_unavailable');
    end if;
    chosen_date := p_delivery_date;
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
      address_lat, address_lng, delivery_date, time_note, notes, source, idempotency_key,
      shipping_fee
    ) values (
      po.store_id, po.id, btrim(p_customer_name), p_customer_wa, p_fulfillment,
      case when p_fulfillment = 'delivery' then btrim(p_address) end,
      case when p_fulfillment = 'delivery' then nullif(btrim(p_address_note), '') end,
      case when p_fulfillment = 'delivery' then p_address_lat end,
      case when p_fulfillment = 'delivery' then p_address_lng end,
      chosen_date, nullif(btrim(p_time_note), ''), nullif(btrim(p_notes), ''),
      'link', p_idempotency_key,
      -- Ongkir flat PO langsung tercatat (0 = gratis); mode dinamis menunggu owner (NULL).
      case when p_fulfillment = 'pickup' then 0
           when po.shipping_mode = 'flat' then po.shipping_flat_fee end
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

revoke execute on function public.create_order(
  uuid, text, text, public.fulfillment, text, text, text, text, jsonb, uuid, date,
  double precision, double precision
) from public, anon, authenticated;
grant execute on function public.create_order(
  uuid, text, text, public.fulfillment, text, text, text, text, jsonb, uuid, date,
  double precision, double precision
) to service_role;

-- Pesanan manual owner: sama seperti 20261122000000, ditambah titik alamat antar.
create or replace function public.create_manual_order(p_order jsonb, p_items jsonb)
returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  new_order public.orders;
begin
  insert into public.orders (
    store_id, pre_order_id, customer_name, customer_wa, fulfillment, address, address_note,
    address_lat, address_lng,
    delivery_date, time_note, notes, shipping_fee, discount, status, payment_status,
    paid_amount, payment_method, internal_note, source
  )
  select store_id, pre_order_id, customer_name, customer_wa, fulfillment, address, address_note,
         case when fulfillment = 'delivery' then address_lat end,
         case when fulfillment = 'delivery' then address_lng end,
         delivery_date, time_note, notes,
         case when fulfillment = 'delivery' then shipping_fee else 0 end,
         coalesce(discount, 0),
         coalesce(status, 'dikonfirmasi'), coalesce(payment_status, 'belum_bayar'),
         coalesce(paid_amount, 0), payment_method, internal_note, 'manual'
    from jsonb_populate_record(null::public.orders, p_order)
  returning * into new_order;

  perform public.replace_order_items(new_order.id, p_items);
  if not exists (select 1 from public.order_items where order_id = new_order.id) then
    raise exception 'pesanan harus berisi minimal satu menu' using errcode = 'check_violation';
  end if;

  return jsonb_build_object('order_id', new_order.id, 'code', new_order.code);
end;
$$;
