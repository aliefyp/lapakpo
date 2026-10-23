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

-- PO tanggal tetap: kirim 5 hari lagi, tutup 3 hari lagi.
insert into public.pre_orders (id, store_id, title, description, status, closes_at, date_mode, fixed_date)
values (
  '44444444-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222',
  'PO Brownies & Nastar', 'Produksi sekali, kirim serentak.', 'open',
  now() + interval '3 days', 'fixed', current_date + 5
);
insert into public.po_items (pre_order_id, product_id, price, quota_per_date, sort) values
  ('44444444-0000-0000-0000-000000000001', '33333333-0000-0000-0000-000000000001', 85000, 30, 1),
  ('44444444-0000-0000-0000-000000000001', '33333333-0000-0000-0000-000000000002', 115000, 20, 2);

-- PO rentang tanggal: pemesan memilih tanggal, minimal H-1, 14 hari ke depan.
insert into public.pre_orders (
  id, store_id, title, description, status, closes_at, date_mode,
  range_start, range_end, min_lead_days, blocked_dates
) values (
  '44444444-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222',
  'PO Harian', 'Risoles dan bolu, dibuat tiap pagi.', 'open',
  now() + interval '14 days', 'range', current_date + 1, current_date + 14, 1,
  array[current_date + 7]
);
insert into public.po_items (pre_order_id, product_id, price, quota_per_date, sort) values
  ('44444444-0000-0000-0000-000000000002', '33333333-0000-0000-0000-000000000003', 45000, 15, 1),
  ('44444444-0000-0000-0000-000000000002', '33333333-0000-0000-0000-000000000004', 70000, null, 2);
