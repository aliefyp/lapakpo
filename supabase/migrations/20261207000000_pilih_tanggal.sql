-- Pemesan memilih tanggal antar/ambil dari daftar tanggal yang disiapkan owner di PO.
-- Kuota tetap total per PO; tanggal antar dan ambil sama. `delivery_date` PO tetap ada sebagai
-- tanggal paling awal (urutan, laporan, dashboard), `delivery_dates` berisi semua pilihannya.

-- 1. Daftar tanggal PO -------------------------------------------------------------------

alter table public.pre_orders add column delivery_dates date[];
update public.pre_orders set delivery_dates = array[delivery_date];
alter table public.pre_orders alter column delivery_dates set not null;
-- Kosong = belum diisi; trigger di bawah mengisinya dari delivery_date.
alter table public.pre_orders alter column delivery_dates set default '{}';
alter table public.pre_orders
  add constraint pre_orders_delivery_dates_count
  check (cardinality(delivery_dates) between 1 and 14);

-- Daftar diurutkan tanpa duplikat; delivery_date selalu tanggal pertamanya. Jalur lama yang hanya
-- mengubah delivery_date memperlakukan PO sebagai satu tanggal.
create or replace function public.pre_order_normalize_dates() returns trigger
language plpgsql as $$
begin
  if new.delivery_dates is null or cardinality(new.delivery_dates) = 0 then
    new.delivery_dates := array[new.delivery_date];
  elsif tg_op = 'UPDATE'
        and new.delivery_dates = old.delivery_dates
        and new.delivery_date is distinct from old.delivery_date then
    new.delivery_dates := array[new.delivery_date];
  end if;
  select array_agg(distinct d order by d) into new.delivery_dates
    from unnest(new.delivery_dates) d
   where d is not null;
  new.delivery_date := new.delivery_dates[1];
  return new;
end;
$$;
create trigger pre_orders_normalize_dates
  before insert or update of delivery_date, delivery_dates on public.pre_orders
  for each row execute function public.pre_order_normalize_dates();

-- 2. Tanggal pesanan harus salah satu tanggal PO -------------------------------------------

-- PO satu tanggal: pesanan selalu di tanggal itu (seperti sebelumnya). PO beberapa tanggal:
-- tanggal kosong diisi tanggal pertama, tanggal di luar daftar ditolak.
create or replace function public.order_delivery_date_from_po() returns trigger
language plpgsql as $$
declare
  dates date[];
begin
  select delivery_dates into dates from public.pre_orders where id = new.pre_order_id;
  if cardinality(dates) = 1 or new.delivery_date is null then
    new.delivery_date := dates[1];
  elsif not (new.delivery_date = any (dates)) then
    raise exception 'delivery_date_unavailable' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

-- Owner mengubah tanggal PO. Dulu satu tanggal: pemesan tidak memilih, jadi pesanan ikut pindah ke
-- tanggal pertama yang baru. Dulu beberapa tanggal: tanggal yang sudah dipilih pesanan aktif tidak
-- boleh dihapus; pesanan batal pindah ke tanggal pertama.
create or replace function public.pre_order_move_orders() returns trigger
language plpgsql as $$
begin
  if cardinality(old.delivery_dates) > 1 and exists (
    select 1 from public.orders
     where pre_order_id = new.id
       and status <> 'batal'
       and not (delivery_date = any (new.delivery_dates))
  ) then
    raise exception 'delivery_date_in_use' using errcode = 'check_violation';
  end if;
  update public.orders
     set delivery_date = new.delivery_date
   where pre_order_id = new.id
     and not (delivery_date = any (new.delivery_dates));
  return null;
end;
$$;
drop trigger pre_orders_move_orders on public.pre_orders;
create trigger pre_orders_move_orders
  after update of delivery_date, delivery_dates on public.pre_orders
  for each row when (old.delivery_dates is distinct from new.delivery_dates)
  execute function public.pre_order_move_orders();

-- 3. Checkout menerima tanggal pilihan pemesan -----------------------------------------------

drop function public.create_order(
  uuid, text, text, public.fulfillment, text, text, text, text, jsonb, uuid
);

-- Sama seperti 20261122000000, ditambah p_delivery_date.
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
  p_delivery_date date default null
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
      delivery_date, time_note, notes, source, idempotency_key, shipping_fee
    ) values (
      po.store_id, po.id, btrim(p_customer_name), p_customer_wa, p_fulfillment,
      case when p_fulfillment = 'delivery' then btrim(p_address) end,
      case when p_fulfillment = 'delivery' then nullif(btrim(p_address_note), '') end,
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
  uuid, text, text, public.fulfillment, text, text, text, text, jsonb, uuid, date
) from public, anon, authenticated;
grant execute on function public.create_order(
  uuid, text, text, public.fulfillment, text, text, text, text, jsonb, uuid, date
) to service_role;
