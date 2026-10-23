-- Larisin: skema awal (lihat docs/spec.md §5)

create type public.po_status as enum ('draft', 'open', 'closed');
create type public.date_mode as enum ('fixed', 'range');
create type public.fulfillment as enum ('pickup', 'delivery');
create type public.order_status as enum (
  'baru', 'dikonfirmasi', 'diproses', 'siap', 'dikirim', 'selesai', 'batal'
);
create type public.payment_status as enum ('belum_bayar', 'dp', 'lunas');
create type public.payment_method as enum ('transfer', 'qris', 'cod', 'tunai');
create type public.order_source as enum ('link', 'manual');

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------- stores

create table public.stores (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete restrict,
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 40),
  name text not null check (char_length(name) between 1 and 80),
  description text,
  logo_path text,
  theme_key text not null default 'krem-klasik',
  wa_number text not null check (wa_number ~ '^62[0-9]{8,13}$'),
  pickup_address text,
  pickup_maps_url text,
  timezone text not null default 'Asia/Jakarta'
    check (timezone in ('Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.stores (owner_id);
create trigger stores_touch before update on public.stores
  for each row execute function public.touch_updated_at();

-- -------------------------------------------------------------- products

create table public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  description text,
  photo_path text,
  base_price integer not null check (base_price >= 0),
  is_active boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.products (store_id);
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

-- ------------------------------------------------------------ pre_orders

create table public.pre_orders (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  description text,
  status public.po_status not null default 'draft',
  closes_at timestamptz not null,
  date_mode public.date_mode not null,
  fixed_date date,
  range_start date,
  range_end date,
  min_lead_days integer not null default 1 check (min_lead_days between 0 and 60),
  blocked_dates date[] not null default '{}',
  allow_pickup boolean not null default true,
  allow_delivery boolean not null default true,
  pickup_address text,
  pickup_maps_url text,
  pickup_time_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (date_mode = 'fixed' and fixed_date is not null)
    or (date_mode = 'range' and range_start is not null and range_end is not null
        and range_end >= range_start)
  ),
  check (allow_pickup or allow_delivery),
  unique (id, store_id)
);
create index on public.pre_orders (store_id, status);
create trigger pre_orders_touch before update on public.pre_orders
  for each row execute function public.touch_updated_at();

create table public.po_items (
  id uuid primary key default gen_random_uuid(),
  pre_order_id uuid not null references public.pre_orders (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete restrict,
  price integer not null check (price >= 0),
  quota_per_date integer check (quota_per_date > 0),
  sort integer not null default 0,
  unique (pre_order_id, product_id)
);

-- ---------------------------------------------------------------- orders

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  pre_order_id uuid not null,
  code text not null default '', -- diisi trigger assign_order_code
  access_token text not null default replace(gen_random_uuid()::text, '-', ''),
  customer_name text not null check (char_length(customer_name) between 1 and 80),
  customer_wa text not null check (customer_wa ~ '^62[0-9]{8,13}$'),
  fulfillment public.fulfillment not null,
  address text,
  address_note text,
  delivery_date date not null,
  time_note text,
  notes text,
  subtotal integer not null default 0,
  shipping_fee integer not null default 0 check (shipping_fee >= 0),
  discount integer not null default 0 check (discount >= 0),
  total integer generated always as (subtotal + shipping_fee - discount) stored,
  status public.order_status not null default 'baru',
  payment_status public.payment_status not null default 'belum_bayar',
  paid_amount integer not null default 0 check (paid_amount >= 0),
  payment_method public.payment_method,
  source public.order_source not null default 'link',
  internal_note text,
  idempotency_key uuid unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (store_id, code),
  -- PO harus milik toko yang sama dengan pesanan.
  foreign key (pre_order_id, store_id) references public.pre_orders (id, store_id)
    on delete restrict,
  check (fulfillment <> 'delivery' or coalesce(btrim(address), '') <> '')
);
create index on public.orders (store_id, delivery_date);
create index on public.orders (pre_order_id, delivery_date);
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  po_item_id uuid not null references public.po_items (id) on delete restrict,
  product_name text not null,
  price integer not null check (price >= 0),
  qty integer not null check (qty > 0)
);
create index on public.order_items (order_id);
create index on public.order_items (po_item_id);

-- Menu PO harus produk toko yang sama; item pesanan harus dari PO pesanan tersebut.
create or replace function public.check_po_item_store() returns trigger
language plpgsql as $$
begin
  if not exists (
    select 1 from public.pre_orders po join public.products p on p.store_id = po.store_id
     where po.id = new.pre_order_id and p.id = new.product_id
  ) then
    raise exception 'produk bukan milik toko PO ini' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger po_items_check_store before insert or update on public.po_items
  for each row execute function public.check_po_item_store();

create or replace function public.check_order_item_po() returns trigger
language plpgsql as $$
begin
  if not exists (
    select 1 from public.orders o join public.po_items pi on pi.pre_order_id = o.pre_order_id
     where o.id = new.order_id and pi.id = new.po_item_id
  ) then
    raise exception 'menu bukan bagian dari PO pesanan ini' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger order_items_check_po before insert or update on public.order_items
  for each row execute function public.check_order_item_po();

-- Kode pesanan pendek, unik per toko. Huruf/angka yang mirip (0/O, 1/I/L) dibuang.
create or replace function public.assign_order_code() returns trigger
language plpgsql as $$
declare
  alphabet constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  candidate text;
begin
  if new.code <> '' then
    return new;
  end if;
  loop
    candidate := '';
    for i in 1..5 loop
      candidate := candidate || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (
      select 1 from public.orders where store_id = new.store_id and code = candidate
    );
  end loop;
  new.code := candidate;
  return new;
end;
$$;
create trigger orders_assign_code before insert on public.orders
  for each row execute function public.assign_order_code();

-- Subtotal selalu mengikuti order_items (berlaku juga saat owner mengubah pesanan).
create or replace function public.recalc_order_subtotal() returns trigger
language plpgsql as $$
declare
  target uuid := coalesce(new.order_id, old.order_id);
begin
  update public.orders
     set subtotal = coalesce(
       (select sum(price * qty) from public.order_items where order_id = target), 0)
   where id = target;
  if tg_op = 'UPDATE' and new.order_id is distinct from old.order_id then
    update public.orders
       set subtotal = coalesce(
         (select sum(price * qty) from public.order_items where order_id = old.order_id), 0)
     where id = old.order_id;
  end if;
  return null;
end;
$$;
create trigger order_items_recalc after insert or update or delete on public.order_items
  for each row execute function public.recalc_order_subtotal();

-- ------------------------------------------------------------- RLS

create or replace function public.owns_store(p_store_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.stores where id = p_store_id and owner_id = (select auth.uid())
  );
$$;

alter table public.stores enable row level security;
alter table public.products enable row level security;
alter table public.pre_orders enable row level security;
alter table public.po_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Toko: publik boleh baca (halaman toko); owner boleh ubah tokonya. Pembuatan toko lewat admin.
create policy "stores public read" on public.stores
  for select using (true);
create policy "stores owner update" on public.stores
  for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- Menu bukan rahasia; status aktif hanya mengatur katalog owner.
create policy "products public read" on public.products
  for select using (true);
create policy "products owner write" on public.products
  for all to authenticated
  using (public.owns_store(store_id)) with check (public.owns_store(store_id));

-- PO draf hanya terlihat oleh owner; PO tutup tetap terlihat agar halaman toko bisa menampilkannya.
create policy "pre_orders public read" on public.pre_orders
  for select using (status <> 'draft' or public.owns_store(store_id));
create policy "pre_orders owner write" on public.pre_orders
  for all to authenticated
  using (public.owns_store(store_id)) with check (public.owns_store(store_id));

create policy "po_items public read" on public.po_items
  for select using (
    exists (
      select 1 from public.pre_orders po
      where po.id = pre_order_id and (po.status <> 'draft' or public.owns_store(po.store_id))
    )
  );
create policy "po_items owner write" on public.po_items
  for all to authenticated
  using (exists (select 1 from public.pre_orders po
                 where po.id = pre_order_id and public.owns_store(po.store_id)))
  with check (exists (select 1 from public.pre_orders po
                      where po.id = pre_order_id and public.owns_store(po.store_id)));

-- Pesanan: hanya owner. Pemesan membuat pesanan lewat create_order (server).
create policy "orders owner all" on public.orders
  for all to authenticated
  using (public.owns_store(store_id)) with check (public.owns_store(store_id));
create policy "order_items owner all" on public.order_items
  for all to authenticated
  using (exists (select 1 from public.orders o
                 where o.id = order_id and public.owns_store(o.store_id)))
  with check (exists (select 1 from public.orders o
                      where o.id = order_id and public.owns_store(o.store_id)));

-- ------------------------------------------------------- quota helpers

-- Qty terpakai per menu PO untuk satu tanggal kirim (pesanan Batal tidak dihitung).
create or replace function public.po_item_usage(p_pre_order_id uuid, p_delivery_date date)
returns table (po_item_id uuid, used integer)
language sql stable security definer set search_path = '' as $$
  select oi.po_item_id, sum(oi.qty)::integer
    from public.order_items oi
    join public.orders o on o.id = oi.order_id
   where o.pre_order_id = p_pre_order_id
     and o.delivery_date = p_delivery_date
     and o.status <> 'batal'
   group by oi.po_item_id;
$$;
grant execute on function public.po_item_usage(uuid, date) to anon, authenticated;

-- --------------------------------------------------------- create_order

-- Membuat pesanan dari halaman toko. Mengembalikan jsonb:
--   { ok: true, order_id, code, access_token }
--   { ok: false, error: 'po_not_found' | 'po_closed' | 'fulfillment_not_allowed'
--                      | 'address_required' | 'invalid_date' | 'invalid_items'
--                      | 'quota_exceeded', items?: [{ po_item_id, product_name, remaining }] }
create or replace function public.create_order(
  p_pre_order_id uuid,
  p_delivery_date date,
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
  store public.stores;
  local_today date;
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

  select * into store from public.stores where id = po.store_id;
  local_today := (now() at time zone store.timezone)::date;

  if (p_fulfillment = 'pickup' and not po.allow_pickup)
     or (p_fulfillment = 'delivery' and not po.allow_delivery) then
    return jsonb_build_object('ok', false, 'error', 'fulfillment_not_allowed');
  end if;
  if p_fulfillment = 'delivery' and coalesce(btrim(p_address), '') = '' then
    return jsonb_build_object('ok', false, 'error', 'address_required');
  end if;

  if po.date_mode = 'fixed' then
    if p_delivery_date is distinct from po.fixed_date then
      return jsonb_build_object('ok', false, 'error', 'invalid_date');
    end if;
  elsif p_delivery_date is null
     or p_delivery_date < po.range_start
     or p_delivery_date > po.range_end
     or p_delivery_date < local_today + po.min_lead_days
     or p_delivery_date = any (po.blocked_dates) then
    return jsonb_build_object('ok', false, 'error', 'invalid_date');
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
    select r.po_item_id, r.qty, pi.quota_per_date, p.name as product_name,
           coalesce(u.used, 0) as used
      from jsonb_to_recordset(req_items) r(po_item_id uuid, qty integer)
      join public.po_items pi on pi.id = r.po_item_id
      join public.products p on p.id = pi.product_id
      left join public.po_item_usage(po.id, p_delivery_date) u on u.po_item_id = r.po_item_id
  loop
    if req.quota_per_date is not null and req.used + req.qty > req.quota_per_date then
      short := short || jsonb_build_object(
        'po_item_id', req.po_item_id,
        'product_name', req.product_name,
        'remaining', greatest(req.quota_per_date - req.used, 0));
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
      p_delivery_date, nullif(btrim(p_time_note), ''), nullif(btrim(p_notes), ''),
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
  uuid, date, text, text, public.fulfillment, text, text, text, text, jsonb, uuid
) from public, anon, authenticated;
grant execute on function public.create_order(
  uuid, date, text, text, public.fulfillment, text, text, text, text, jsonb, uuid
) to service_role;
