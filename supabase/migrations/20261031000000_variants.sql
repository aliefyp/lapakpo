-- Varian menu: satu pilihan wajib per menu (ukuran, rasa, warna) dengan harga dan kuota sendiri.
-- Varian adalah menu anak (`products` biasa) di bawah satu menu induk, jadi `po_items`, kuota,
-- `create_order`, keranjang, dan rekap yang ada tidak berubah. Lihat docs/varian.md.

alter table public.products
  add column variant_label text check (char_length(btrim(variant_label)) between 1 and 30),
  add column parent_id uuid references public.products (id) on delete restrict,
  add column variant_name text check (char_length(btrim(variant_name)) between 1 and 25);

-- Menu biasa: ketiganya kosong. Induk: hanya variant_label. Anak: parent_id dan variant_name.
alter table public.products
  add constraint products_variant_shape check (
    (variant_label is null and parent_id is null and variant_name is null)
    or (variant_label is not null and parent_id is null and variant_name is null)
    or (variant_label is null and parent_id is not null and variant_name is not null)
  ),
  -- Nama gabungan "<induk> · <varian>" harus tetap muat dalam 80 karakter.
  add constraint products_group_name_length check (
    variant_label is null or char_length(name) <= 50
  );

create index on public.products (parent_id);
create unique index products_variant_name_unique
  on public.products (parent_id, lower(variant_name)) where parent_id is not null;

-- Anak harus satu toko dengan induknya, induknya harus menu induk, dan namanya disusun otomatis.
create or replace function public.products_variant_rules() returns trigger
language plpgsql set search_path = '' as $$
declare
  parent public.products;
begin
  if new.parent_id is not null then
    select * into parent from public.products where id = new.parent_id;
    if not found or parent.store_id <> new.store_id then
      raise exception 'varian harus satu toko dengan menu induknya' using errcode = 'check_violation';
    end if;
    if parent.variant_label is null then
      raise exception 'menu induk tidak punya pilihan varian' using errcode = 'check_violation';
    end if;
    new.name := parent.name || ' · ' || new.variant_name;
    new.category_id := parent.category_id;
  end if;
  if tg_op = 'UPDATE' and old.variant_label is not null and new.variant_label is null
     and exists (select 1 from public.products where parent_id = new.id) then
    raise exception 'menu induk masih punya varian' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger products_variant_rules before insert or update on public.products
  for each row execute function public.products_variant_rules();

-- Nama dan kategori induk berubah: susun ulang semua anaknya.
create or replace function public.products_sync_variants() returns trigger
language plpgsql set search_path = '' as $$
begin
  update public.products set variant_name = variant_name where parent_id = new.id;
  return null;
end;
$$;
create trigger products_sync_variants after update of name, category_id on public.products
  for each row
  when (old.variant_label is not null
        and (old.name is distinct from new.name or old.category_id is distinct from new.category_id))
  execute function public.products_sync_variants();

-- Menu induk hanya wadah: tidak bisa dipesan.
create or replace function public.check_po_item_not_group() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.products where id = new.product_id and variant_label is not null) then
    raise exception 'menu induk tidak bisa dipesan; pilih variannya' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger po_items_not_group before insert or update of product_id on public.po_items
  for each row execute function public.check_po_item_not_group();

-- Add-on belum didukung untuk menu bervarian.
create or replace function public.check_addon_not_variant() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.products
             where id = new.product_id and (variant_label is not null or parent_id is not null)) then
    raise exception 'menu bervarian belum mendukung add-on' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger product_addons_not_variant before insert on public.product_addons
  for each row execute function public.check_addon_not_variant();

-- Simpan induk dan semua variannya dalam satu transaksi. Security invoker: RLS owner berlaku.
-- Varian yang dibuang dihapus bila belum pernah masuk PO, kalau sudah pernah hanya disembunyikan.
create or replace function public.save_product_group(
  p_product_id uuid, p_group jsonb, p_variants jsonb
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  gid uuid;
  v jsonb;
  vid uuid;
  n int := 0;
  keep uuid[] := '{}';
begin
  if jsonb_typeof(p_variants) <> 'array' or jsonb_array_length(p_variants) < 2 then
    raise exception 'menu bervarian butuh minimal dua varian' using errcode = 'check_violation';
  end if;

  if p_product_id is null then
    insert into public.products (
      store_id, name, description, photo_path, base_price, is_active, category_id, variant_label
    ) values (
      (p_group->>'store_id')::uuid, p_group->>'name', nullif(p_group->>'description', ''),
      nullif(p_group->>'photo_path', ''), 0, coalesce((p_group->>'is_active')::boolean, true),
      nullif(p_group->>'category_id', '')::uuid, p_group->>'variant_label'
    ) returning id into gid;
  else
    update public.products set
      name = p_group->>'name',
      description = nullif(p_group->>'description', ''),
      photo_path = nullif(p_group->>'photo_path', ''),
      is_active = coalesce((p_group->>'is_active')::boolean, true),
      category_id = case when p_group ? 'category_id'
                         then nullif(p_group->>'category_id', '')::uuid else category_id end,
      variant_label = p_group->>'variant_label'
    where id = p_product_id and variant_label is not null
    returning id into gid;
    if gid is null then
      raise exception 'menu induk tidak ditemukan' using errcode = 'no_data_found';
    end if;
  end if;

  for v in select * from jsonb_array_elements(p_variants) loop
    n := n + 1;
    vid := nullif(v->>'id', '')::uuid;
    if vid is not null then
      update public.products set
        variant_name = v->>'variant_name',
        base_price = (v->>'base_price')::int,
        photo_path = nullif(v->>'photo_path', ''),
        is_active = coalesce((v->>'is_active')::boolean, true),
        sort = n
      where id = vid and parent_id = gid;
      if not found then
        raise exception 'varian tidak ditemukan' using errcode = 'no_data_found';
      end if;
    else
      insert into public.products (
        store_id, name, base_price, photo_path, is_active, sort, parent_id, variant_name
      )
      select store_id, 'varian', (v->>'base_price')::int, nullif(v->>'photo_path', ''),
             coalesce((v->>'is_active')::boolean, true), n, gid, v->>'variant_name'
        from public.products where id = gid
      returning id into vid;
    end if;
    keep := keep || vid;
  end loop;

  delete from public.products p
   where p.parent_id = gid and p.id <> all (keep)
     and not exists (select 1 from public.po_items pi where pi.product_id = p.id);
  -- Yang disembunyikan selalu di belakang yang tampil.
  update public.products set is_active = false, sort = greatest(sort, 1000)
   where parent_id = gid and id <> all (keep);
  return gid;
end;
$$;

revoke execute on function public.save_product_group(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.save_product_group(uuid, jsonb, jsonb) to authenticated, service_role;
