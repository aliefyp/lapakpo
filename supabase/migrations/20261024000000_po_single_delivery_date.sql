-- PO hanya punya satu tanggal kirim: semua pesanan dalam satu PO dikirim di tanggal yang sama.
-- Menggantikan mode "pemesan memilih tanggal" (rentang, H-n, tanggal libur). Kuota menjadi per PO.

-- 1. Tanggal kirim PO -------------------------------------------------------------

alter table public.pre_orders add column delivery_date date;

-- PO bertanggal tetap memakai tanggalnya; PO rentang memakai tanggal pesanan paling awal,
-- atau awal rentang bila belum ada pesanan.
update public.pre_orders po
   set delivery_date = coalesce(
     po.fixed_date,
     (select min(o.delivery_date) from public.orders o where o.pre_order_id = po.id),
     po.range_start
   );

alter table public.pre_orders alter column delivery_date set not null;

alter table public.pre_orders
  drop column date_mode,
  drop column fixed_date,
  drop column range_start,
  drop column range_end,
  drop column min_lead_days,
  drop column blocked_dates;

drop type public.date_mode;

-- 2. Pesanan selalu mengikuti tanggal PO ---------------------------------------------

update public.orders o
   set delivery_date = po.delivery_date
  from public.pre_orders po
 where po.id = o.pre_order_id
   and o.delivery_date is distinct from po.delivery_date;

-- Tanggal kirim pesanan diisi dari PO; nilai dari aplikasi diabaikan.
create or replace function public.order_delivery_date_from_po() returns trigger
language plpgsql as $$
begin
  select delivery_date into new.delivery_date from public.pre_orders where id = new.pre_order_id;
  return new;
end;
$$;
create trigger orders_delivery_date_from_po
  before insert or update of pre_order_id, delivery_date on public.orders
  for each row execute function public.order_delivery_date_from_po();

-- Owner memindahkan tanggal PO: semua pesanannya ikut pindah.
create or replace function public.pre_order_move_orders() returns trigger
language plpgsql as $$
begin
  update public.orders set delivery_date = new.delivery_date where pre_order_id = new.id;
  return null;
end;
$$;
create trigger pre_orders_move_orders
  after update of delivery_date on public.pre_orders
  for each row when (old.delivery_date is distinct from new.delivery_date)
  execute function public.pre_order_move_orders();

-- 3. Kuota per PO ---------------------------------------------------------------------

alter table public.po_items rename column quota_per_date to quota;

drop function public.po_item_usage(uuid, date);

-- Qty terpakai per menu PO (pesanan Batal tidak dihitung).
create or replace function public.po_item_usage(p_pre_order_id uuid)
returns table (po_item_id uuid, used integer)
language sql stable security definer set search_path = '' as $$
  select oi.po_item_id, sum(oi.qty)::integer
    from public.order_items oi
    join public.orders o on o.id = oi.order_id
   where o.pre_order_id = p_pre_order_id
     and o.status <> 'batal'
   group by oi.po_item_id;
$$;
grant execute on function public.po_item_usage(uuid) to anon, authenticated;

-- save_po_items memakai nama kolom kuota yang baru.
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
end;
$$;

-- 4. create_order tanpa pilihan tanggal ------------------------------------------------

drop function public.create_order(
  uuid, date, text, text, public.fulfillment, text, text, text, text, jsonb, uuid
);

-- Membuat pesanan dari halaman toko. Mengembalikan jsonb:
--   { ok: true, order_id, code, access_token }
--   { ok: false, error: 'po_not_found' | 'po_closed' | 'fulfillment_not_allowed'
--                      | 'address_required' | 'invalid_items' | 'quota_exceeded',
--     items?: [{ po_item_id, product_name, remaining }] }
create or replace function public.create_order(
  p_pre_order_id uuid,
  p_customer_name text,
  p_customer_wa text,
  p_fulfillment public.fulfillment,
  p_address text,
  p_address_note text,
  p_time_note text,
  p_notes text,
  p_items jsonb,           -- [{ "po_item_id": uuid, "qty": int }]
  p_idempotency_key uuid
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  po public.pre_orders;
  existing public.orders;
  new_order public.orders;
  short jsonb := '[]'::jsonb;
  req record;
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

  -- Gabungkan qty per menu dan pastikan semua menu milik PO ini.
  begin
    select coalesce(jsonb_agg(jsonb_build_object('po_item_id', id, 'qty', qty)), '[]'::jsonb)
      into req_items
      from (
        select (e ->> 'po_item_id')::uuid as id, sum((e ->> 'qty')::integer)::integer as qty
          from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) e
         group by 1
      ) grouped;
  exception when others then
    return jsonb_build_object('ok', false, 'error', 'invalid_items');
  end;

  if jsonb_array_length(req_items) = 0
     or exists (select 1 from jsonb_to_recordset(req_items) r(po_item_id uuid, qty integer)
                 where r.po_item_id is null or r.qty is null or r.qty <= 0 or r.qty > 999
                    or not exists (select 1 from public.po_items pi
                                    where pi.id = r.po_item_id and pi.pre_order_id = po.id)) then
    return jsonb_build_object('ok', false, 'error', 'invalid_items');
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

  insert into public.order_items (order_id, po_item_id, product_name, price, qty)
  select new_order.id, r.po_item_id, p.name, pi.price, r.qty
    from jsonb_to_recordset(req_items) r(po_item_id uuid, qty integer)
    join public.po_items pi on pi.id = r.po_item_id
    join public.products p on p.id = pi.product_id;

  return jsonb_build_object('ok', true, 'order_id', new_order.id,
                            'code', new_order.code, 'access_token', new_order.access_token);
end;
$$;

revoke execute on function public.create_order(
  uuid, text, text, public.fulfillment, text, text, text, text, jsonb, uuid
) from public, anon, authenticated;
grant execute on function public.create_order(
  uuid, text, text, public.fulfillment, text, text, text, text, jsonb, uuid
) to service_role;
