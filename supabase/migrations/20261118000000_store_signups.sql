-- Asal pendaftaran tiap toko (UTM, click id, referrer) untuk mengukur corong dari landing.
-- Terpisah dari `stores` karena `stores` bisa dibaca publik. RLS aktif tanpa policy: hanya server
-- dengan secret key yang bisa membaca dan menulis.
create table public.store_signups (
  store_id uuid primary key references public.stores (id) on delete cascade,
  source jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.store_signups enable row level security;
revoke all on table public.store_signups from anon, authenticated;
