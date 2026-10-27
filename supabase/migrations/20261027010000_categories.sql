-- Kategori menu: judul pengelompok di halaman toko dan katalog owner (mis. "Dimsum Ori" berisi
-- "Dimsum Ori isi 6", "isi 8", "frozen isi 10"). Satu menu paling banyak satu kategori; menghapus
-- kategori tidak menghapus menunya.

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  description text check (char_length(description) <= 300),
  sort integer not null default 0,
  created_at timestamptz not null default now()
);
create index on public.categories (store_id);

alter table public.products
  add column category_id uuid references public.categories (id) on delete set null;
create index on public.products (category_id);

-- Menu dan kategorinya harus dari toko yang sama.
create or replace function public.check_product_category_store() returns trigger
language plpgsql as $$
begin
  if new.category_id is not null and not exists (
    select 1 from public.categories c where c.id = new.category_id and c.store_id = new.store_id
  ) then
    raise exception 'kategori bukan milik toko menu ini' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger products_check_category before insert or update of category_id, store_id
  on public.products
  for each row execute function public.check_product_category_store();

alter table public.categories enable row level security;

-- Kategori bukan rahasia, sama seperti menu.
create policy "categories public read" on public.categories
  for select using (true);
create policy "categories owner write" on public.categories
  for all to authenticated
  using (public.owns_store(store_id)) with check (public.owns_store(store_id));
