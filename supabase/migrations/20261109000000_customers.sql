-- Pelanggan: satu baris per nomor WhatsApp per toko, terisi otomatis dari pesanan dan bisa diedit
-- owner. Pesanan tetap menyimpan salinan nama dan alamatnya sendiri; mengedit pelanggan tidak
-- mengubah pesanan lama. Jumlah pesanan dan pesanan terakhir dihitung saat dibaca (view di bawah).

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  -- Identitas pelanggan; format sama dengan orders.customer_wa dan tidak diedit dari aplikasi.
  wa text not null check (wa ~ '^62[0-9]{8,13}$'),
  name text not null check (char_length(name) between 1 and 80),
  -- Kebiasaan pelanggan: selalu mengikuti pesanan terbaru, tidak diedit owner.
  fulfillment public.fulfillment,
  address text,
  address_note text,
  -- Catatan owner, mis. "alergi kacang".
  notes text check (char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (store_id, wa)
);
create trigger customers_touch before update on public.customers
  for each row execute function public.touch_updated_at();

alter table public.customers enable row level security;
-- Hanya owner toko itu; tidak ada akses baca publik (berisi nama dan alamat pemesan).
create policy "customers owner all" on public.customers
  for all to authenticated
  using (public.owns_store(store_id)) with check (public.owns_store(store_id));
revoke all on public.customers from anon;

-- Hitungan pelanggan per nomor: dipakai view di bawah dan halaman riwayat.
create index orders_store_wa_idx on public.orders (store_id, customer_wa);

-- Pengisian awal dari pesanan yang sudah ada. Nama dan cara terima dari pesanan terbaru; alamat
-- dan patokan dari pesanan terbaru yang beralamat (pesanan ambil sendiri tidak punya alamat).
insert into public.customers (store_id, wa, name, fulfillment, address, address_note)
select l.store_id, l.customer_wa, l.customer_name, l.fulfillment, a.address, a.address_note
  from (
    select distinct on (store_id, customer_wa)
           store_id, customer_wa, customer_name, fulfillment
      from public.orders
     order by store_id, customer_wa, created_at desc
  ) l
  left join lateral (
    select o.address, o.address_note
      from public.orders o
     where o.store_id = l.store_id
       and o.customer_wa = l.customer_wa
       and btrim(coalesce(o.address, '')) <> ''
     order by o.created_at desc
     limit 1
  ) a on true;

-- Setiap pesanan baru (dari link toko maupun yang dicatat owner) memperbarui pelanggannya.
-- Security definer: pemesan tidak punya akun dan tidak boleh menulis customers sendiri.
-- Aturan: hasil edit owner menang. Nama tidak pernah ditimpa; alamat dan patokan hanya terisi bila
-- masih kosong; cara terima selalu mengikuti pesanan terbaru.
create function public.sync_customer_from_order() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.customers as c (store_id, wa, name, fulfillment, address, address_note)
  values (new.store_id, new.customer_wa, new.customer_name, new.fulfillment,
          new.address, new.address_note)
  on conflict (store_id, wa) do update set
    fulfillment = excluded.fulfillment,
    address = case when btrim(coalesce(c.address, '')) = '' then excluded.address else c.address end,
    address_note = case
      when btrim(coalesce(c.address_note, '')) = '' then excluded.address_note
      else c.address_note
    end;
  return new;
end;
$$;
revoke execute on function public.sync_customer_from_order() from public, anon, authenticated;

create trigger orders_sync_customer after insert on public.orders
  for each row execute function public.sync_customer_from_order();

-- Daftar pelanggan dengan hitungan pesanan (yang batal tidak dihitung). security_invoker: RLS
-- customers dan orders tetap berlaku untuk pemanggil.
create view public.customer_summaries with (security_invoker = true) as
select c.id, c.store_id, c.wa, c.name, c.fulfillment, c.address, c.address_note, c.notes,
       c.created_at, c.updated_at,
       s.order_count::int as order_count, s.last_order_at
  from public.customers c
  left join lateral (
    select count(*) as order_count, max(o.created_at) as last_order_at
      from public.orders o
     where o.store_id = c.store_id and o.customer_wa = c.wa and o.status <> 'batal'
  ) s on true;
revoke all on public.customer_summaries from anon;
