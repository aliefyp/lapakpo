-- Tahap 7: foto menu/logo di Storage dan penyimpanan menu PO.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('toko', 'toko', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Owner hanya boleh menulis di folder <store_id>/ miliknya.
create or replace function public.owns_store_folder(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.stores
     where id::text = (storage.foldername(p_name))[1]
       and owner_id = (select auth.uid())
  );
$$;

create policy "toko owner insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'toko' and public.owns_store_folder(name));
create policy "toko owner update" on storage.objects for update to authenticated
  using (bucket_id = 'toko' and public.owns_store_folder(name));
create policy "toko owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'toko' and public.owns_store_folder(name));

-- Simpan daftar menu PO: tambah, ubah harga/kuota/urutan, hapus yang tidak dipilih.
-- Menu yang sudah pernah dipesan tidak bisa dihapus dari PO.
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

  insert into public.po_items (pre_order_id, product_id, price, quota_per_date, sort)
  select p_pre_order_id, r.product_id, r.price, nullif(r.quota_per_date, 0), r.sort
    from jsonb_to_recordset(p_items) r(product_id uuid, price integer, quota_per_date integer, sort integer)
  on conflict (pre_order_id, product_id) do update
     set price = excluded.price,
         quota_per_date = excluded.quota_per_date,
         sort = excluded.sort;
end;
$$;

revoke execute on function public.save_po_items(uuid, jsonb) from public, anon;
grant execute on function public.save_po_items(uuid, jsonb) to authenticated, service_role;
