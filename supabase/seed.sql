-- Data DEMO untuk pengembangan lokal. Bukan data UMKM nyata.
-- Login owner demo: owner@demo.larisin.id / demo12345

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values (
  '00000000-0000-0000-0000-000000000000', '11111111-1111-1111-1111-111111111111',
  'authenticated', 'authenticated', 'owner@demo.larisin.id',
  extensions.crypt('demo12345', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
);

insert into auth.identities (
  id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
) values (
  gen_random_uuid(), '11111111-1111-1111-1111-111111111111',
  '11111111-1111-1111-1111-111111111111',
  '{"sub":"11111111-1111-1111-1111-111111111111","email":"owner@demo.larisin.id"}',
  'email', now(), now(), now()
);

insert into public.stores (id, owner_id, slug, name, description, wa_number, pickup_address, pickup_maps_url)
values (
  '22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111',
  'dapur-demo', 'Dapur Demo', 'Toko contoh untuk mencoba Larisin.', '6281234567890',
  'Jl. Contoh No. 1, Kecamatan Demo', 'https://maps.google.com/?q=-6.2,106.8'
);

insert into public.products (id, store_id, name, description, base_price, sort) values
  ('33333333-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222',
   'Brownies Panggang', 'Loyang 20x20, potong 16.', 85000, 1),
  ('33333333-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222',
   'Nastar Premium', 'Toples 500 gr.', 120000, 2),
  ('33333333-0000-0000-0000-000000000003', '22222222-2222-2222-2222-222222222222',
   'Risoles Mayo (isi 10)', 'Frozen, tinggal goreng.', 45000, 3),
  ('33333333-0000-0000-0000-000000000004', '22222222-2222-2222-2222-222222222222',
   'Bolu Pandan', 'Diameter 22 cm.', 70000, 4);

-- Add-on demo: Taburan keju bisa dipilih di Bolu Pandan.
insert into public.addons (id, store_id, name, price, sort) values
  ('66666666-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222',
   'Taburan keju', 5000, 1);
insert into public.product_addons (product_id, addon_id) values
  ('33333333-0000-0000-0000-000000000004', '66666666-0000-0000-0000-000000000001');

-- PO 1: draf PO berikutnya (satu toko hanya boleh membuka satu PO), kirim 5 hari lagi.
insert into public.pre_orders (id, store_id, title, description, status, closes_at, delivery_date)
values (
  '44444444-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222',
  'PO Brownies & Nastar', 'Produksi sekali, kirim serentak.', 'draft',
  now() + interval '3 days', current_date + 5
);
insert into public.po_items (pre_order_id, product_id, price, quota, sort) values
  ('44444444-0000-0000-0000-000000000001', '33333333-0000-0000-0000-000000000001', 85000, 30, 1),
  ('44444444-0000-0000-0000-000000000001', '33333333-0000-0000-0000-000000000002', 115000, 20, 2);

-- PO 2: PO yang sedang dibuka, kirim lusa, tutup besok. Pesanan demo di bawah memakai PO ini.
insert into public.pre_orders (id, store_id, title, description, status, closes_at, delivery_date)
values (
  '44444444-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222',
  'PO Risoles & Bolu', 'Risoles dan bolu, dibuat pagi hari kirim.', 'open',
  now() + interval '1 day', current_date + 2
);
insert into public.po_items (pre_order_id, product_id, price, quota, sort) values
  ('44444444-0000-0000-0000-000000000002', '33333333-0000-0000-0000-000000000003', 45000, 15, 1),
  ('44444444-0000-0000-0000-000000000002', '33333333-0000-0000-0000-000000000004', 70000, null, 2);

-- Pesanan DEMO (PO Risoles & Bolu, H+2) untuk mencoba dashboard owner.
with risoles as (
  select id from public.po_items
   where pre_order_id = '44444444-0000-0000-0000-000000000002'
     and product_id = '33333333-0000-0000-0000-000000000003'
), bolu as (
  select id from public.po_items
   where pre_order_id = '44444444-0000-0000-0000-000000000002'
     and product_id = '33333333-0000-0000-0000-000000000004'
), new_orders as (
  insert into public.orders (
    id, store_id, pre_order_id, customer_name, customer_wa, fulfillment, address, address_note,
    delivery_date, time_note, notes, status, payment_status, paid_amount, shipping_fee, source
  ) values
    ('55555555-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222',
     '44444444-0000-0000-0000-000000000002', 'Contoh Rina', '6281300000001', 'delivery',
     'Jl. Mawar 2, RT 03/RW 04', 'pagar hijau', current_date + 2, 'sore', null,
     'baru', 'belum_bayar', 0, null, 'link'),
    ('55555555-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222',
     '44444444-0000-0000-0000-000000000002', 'Contoh Budi', '6281300000002', 'pickup',
     null, null, current_date + 2, null, 'tanpa sambal', 'dikonfirmasi', 'dp', 50000, 0, 'link'),
    ('55555555-0000-0000-0000-000000000003', '22222222-2222-2222-2222-222222222222',
     '44444444-0000-0000-0000-000000000002', 'Contoh Sari', '6281300000003', 'delivery',
     'Perum Griya Asri Blok C7', null, current_date + 2, 'jam 10', null,
     'diproses', 'lunas', 0, 12000, 'manual'),
    ('55555555-0000-0000-0000-000000000004', '22222222-2222-2222-2222-222222222222',
     '44444444-0000-0000-0000-000000000002', 'Contoh Dewi', '6281300000004', 'pickup',
     null, null, current_date + 2, null, null, 'batal', 'belum_bayar', 0, 0, 'link')
  returning id
)
insert into public.order_items (order_id, po_item_id, product_name, price, qty)
select o.id, i.po_item_id, i.name, i.price, i.qty
  from (values
    ('55555555-0000-0000-0000-000000000001'::uuid, (select id from risoles), 'Risoles Mayo (isi 10)', 45000, 2),
    ('55555555-0000-0000-0000-000000000001'::uuid, (select id from bolu), 'Bolu Pandan', 70000, 1),
    ('55555555-0000-0000-0000-000000000002'::uuid, (select id from risoles), 'Risoles Mayo (isi 10)', 45000, 3),
    ('55555555-0000-0000-0000-000000000003'::uuid, (select id from bolu), 'Bolu Pandan', 70000, 2),
    ('55555555-0000-0000-0000-000000000004'::uuid, (select id from risoles), 'Risoles Mayo (isi 10)', 45000, 1)
  ) as i(order_id, po_item_id, name, price, qty)
  join new_orders o on o.id = i.order_id;
