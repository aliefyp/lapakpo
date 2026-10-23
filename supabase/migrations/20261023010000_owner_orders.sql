-- Owner mengubah pesanan dan membuat pesanan manual (Tahap 6).
-- Fungsi berjalan sebagai pemanggil (security invoker), jadi RLS owner tetap berlaku.

-- Ganti isi pesanan secara atomik. Harga lama dipertahankan untuk menu yang sudah ada
-- di pesanan; menu baru memakai harga PO saat ini.
create or replace function public.replace_order_items(p_order_id uuid, p_items jsonb)
returns void
language plpgsql security invoker set search_path = '' as $$
declare
  old_items jsonb;
begin
  if not exists (select 1 from public.orders where id = p_order_id) then
    raise exception 'pesanan tidak ditemukan' using errcode = 'no_data_found';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'po_item_id', po_item_id, 'price', price, 'product_name', product_name)), '[]'::jsonb)
    into old_items
    from public.order_items where order_id = p_order_id;

  delete from public.order_items where order_id = p_order_id;

  insert into public.order_items (order_id, po_item_id, product_name, price, qty)
  select p_order_id, pi.id,
         coalesce(o.product_name, p.name),
         coalesce(o.price, pi.price),
         r.qty
    from (
      select (e ->> 'po_item_id')::uuid as po_item_id, sum((e ->> 'qty')::integer)::integer as qty
        from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) e
       group by 1
    ) r
    join public.po_items pi on pi.id = r.po_item_id
    join public.products p on p.id = pi.product_id
    left join jsonb_to_recordset(old_items) o(po_item_id uuid, price integer, product_name text)
      on o.po_item_id = r.po_item_id
   where r.qty > 0;
end;
$$;

-- Pesanan manual dari owner: tanpa batas kuota dan batas waktu.
create or replace function public.create_manual_order(p_order jsonb, p_items jsonb)
returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  new_order public.orders;
begin
  insert into public.orders (
    store_id, pre_order_id, customer_name, customer_wa, fulfillment, address, address_note,
    delivery_date, time_note, notes, shipping_fee, discount, status, payment_status,
    paid_amount, payment_method, internal_note, source
  )
  select store_id, pre_order_id, customer_name, customer_wa, fulfillment, address, address_note,
         delivery_date, time_note, notes, coalesce(shipping_fee, 0), coalesce(discount, 0),
         coalesce(status, 'dikonfirmasi'), coalesce(payment_status, 'belum_bayar'),
         coalesce(paid_amount, 0), payment_method, internal_note, 'manual'
    from jsonb_populate_record(null::public.orders, p_order)
  returning * into new_order;

  perform public.replace_order_items(new_order.id, p_items);
  if not exists (select 1 from public.order_items where order_id = new_order.id) then
    raise exception 'pesanan harus berisi minimal satu menu' using errcode = 'check_violation';
  end if;

  return jsonb_build_object('order_id', new_order.id, 'code', new_order.code);
end;
$$;

revoke execute on function public.replace_order_items(uuid, jsonb) from public, anon;
revoke execute on function public.create_manual_order(jsonb, jsonb) from public, anon;
grant execute on function public.replace_order_items(uuid, jsonb) to authenticated, service_role;
grant execute on function public.create_manual_order(jsonb, jsonb) to authenticated, service_role;
