-- Langganan notifikasi push perangkat owner (Web Push). Satu baris per perangkat/browser; satu
-- toko boleh punya beberapa. Pengiriman dari server memakai secret key, jadi melewati RLS.

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique check (endpoint like 'https://%' and char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) between 1 and 200),
  auth text not null check (char_length(auth) between 1 and 100),
  device_label text not null default '' check (char_length(device_label) <= 80),
  created_at timestamptz not null default now()
);
create index on public.push_subscriptions (store_id);

alter table public.push_subscriptions enable row level security;

-- Owner hanya mengelola langganan tokonya; anon tidak punya akses sama sekali.
create policy "push_subscriptions owner read" on public.push_subscriptions
  for select to authenticated using (public.owns_store(store_id));
create policy "push_subscriptions owner insert" on public.push_subscriptions
  for insert to authenticated
  with check (public.owns_store(store_id) and user_id = auth.uid());
create policy "push_subscriptions owner delete" on public.push_subscriptions
  for delete to authenticated using (public.owns_store(store_id));

-- Batas perangkat per toko, dijaga di database supaya tidak bisa dilewati dari klien.
create or replace function public.limit_push_subscriptions() returns trigger
language plpgsql as $$
begin
  if (select count(*) from public.push_subscriptions where store_id = new.store_id) >= 10 then
    raise exception 'terlalu banyak perangkat untuk toko ini' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger push_subscriptions_limit before insert on public.push_subscriptions
  for each row execute function public.limit_push_subscriptions();
