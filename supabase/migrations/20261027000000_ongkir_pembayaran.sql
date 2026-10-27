-- Ongkir per PO dan info pembayaran toko.
--
-- Setiap PO memilih cara ongkir untuk pesanan diantar:
--   flat    : nominal tetap yang langsung masuk ke pesanan saat checkout (0 = gratis ongkir);
--   dinamis : owner mengisi ongkir per pesanan sesudahnya (alur sebelumnya, tetap default).
-- Toko menyimpan info pembayaran (teks bebas) dan gambar QRIS opsional untuk ditampilkan ke
-- pemesan setelah checkout.

create type public.shipping_mode as enum ('flat', 'dinamis');

alter table public.pre_orders
  add column shipping_mode public.shipping_mode not null default 'dinamis',
  add column shipping_flat_fee integer not null default 0
    check (shipping_flat_fee between 0 and 10000000);

alter table public.stores
  add column payment_info text check (char_length(payment_info) <= 1000),
  add column payment_qris_path text;

-- Sama seperti versi add-on (20261026000000), ditambah ongkir flat saat pesanan dibuat.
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
      delivery_date, time_note, notes, source, idempotency_key, shipping_fee
    ) values (
      po.store_id, po.id, btrim(p_customer_name), p_customer_wa, p_fulfillment,
      case when p_fulfillment = 'delivery' then btrim(p_address) end,
      case when p_fulfillment = 'delivery' then nullif(btrim(p_address_note), '') end,
      po.delivery_date, nullif(btrim(p_time_note), ''), nullif(btrim(p_notes), ''),
      'link', p_idempotency_key,
      -- Ongkir flat PO langsung tercatat (0 = gratis); mode dinamis menunggu owner.
      case when p_fulfillment = 'delivery' and po.shipping_mode = 'flat'
           then po.shipping_flat_fee else 0 end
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
