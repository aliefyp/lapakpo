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

-- Toko demo memakai paket Pro supaya semua fitur bisa diperagakan.
insert into public.stores (id, owner_id, slug, name, description, wa_number, pickup_address, pickup_maps_url, plan)
values (
  '22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111',
  'dapur-demo', 'Dapur Demo', 'Toko contoh untuk mencoba Larisin.', '6281234567890',
  'Jl. Contoh No. 1, Kecamatan Demo', 'https://maps.google.com/?q=-6.2,106.8', 'pro'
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

-- HPP demo untuk Laporan. Risoles sengaja bermargin tipis (≈24%) supaya penandanya terlihat.
insert into public.product_costs (product_id, hpp) values
  ('33333333-0000-0000-0000-000000000001', 52000),
  ('33333333-0000-0000-0000-000000000002', 70000),
  ('33333333-0000-0000-0000-000000000003', 34000),
  ('33333333-0000-0000-0000-000000000004', 38000);
insert into public.addon_costs (addon_id, hpp) values
  ('66666666-0000-0000-0000-000000000001', 2000);

-- PO 1: draf PO berikutnya (satu toko hanya boleh membuka satu PO). Pemesan memilih antar/ambil
-- 5 atau 6 hari lagi.
insert into public.pre_orders (
  id, store_id, title, description, status, closes_at, delivery_date, delivery_dates
)
values (
  '44444444-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222',
  'PO Brownies & Nastar', 'Produksi sekali, pilih tanggal antar/ambil.', 'draft',
  now() + interval '3 days', current_date + 5, array[current_date + 5, current_date + 6]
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

-- Riwayat 3 bulan terakhir untuk grafik Keuangan: PO yang sudah tutup dengan pesanan selesai dan
-- lunas, jadi tidak menambah "Perlu ditangani" atau tagihan. Pelanggannya sengaja berbeda dari
-- Contoh Rina/Budi/Sari/Dewi supaya tes pelanggan dan pesanan tidak terpengaruh.
do $$
declare
  store constant uuid := '22222222-2222-2222-2222-222222222222';
  names constant text[] := array['Contoh Ayu', 'Contoh Tono', 'Contoh Wati', 'Contoh Joko', 'Contoh Mega'];
  was constant text[] := array['6281500000001', '6281500000002', '6281500000003', '6281500000004', '6281500000005'];
  po record;
  kirim date;
  order_id uuid;
  i int;
begin
  for po in
    select * from (values
      ('44444444-0000-0000-0000-000000000011'::uuid, 'PO Brownies Awal Musim', 3, 14, 4),
      ('44444444-0000-0000-0000-000000000012'::uuid, 'PO Risoles Gajian', 2, 8, 3),
      ('44444444-0000-0000-0000-000000000013'::uuid, 'PO Bolu Akhir Bulan', 2, 24, 5),
      ('44444444-0000-0000-0000-000000000014'::uuid, 'PO Nastar Lebih Awal', 1, 10, 6),
      ('44444444-0000-0000-0000-000000000015'::uuid, 'PO Brownies & Bolu', 1, 25, 5)
    ) as t(id, title, months_ago, day, orders)
  loop
    kirim := (date_trunc('month', current_date) - make_interval(months => po.months_ago))::date + (po.day - 1);
    insert into public.pre_orders (id, store_id, title, description, status, closes_at, delivery_date)
    values (po.id, store, po.title, 'PO yang sudah selesai.', 'closed',
            (kirim - 2)::timestamptz + interval '20 hours', kirim);
    -- Kuota berbeda per menu supaya Laporan menunjukkan menu yang laris dan yang kurang laku.
    insert into public.po_items (pre_order_id, product_id, price, quota, sort) values
      (po.id, '33333333-0000-0000-0000-000000000001', 85000, 4, 1),
      (po.id, '33333333-0000-0000-0000-000000000002', 115000, 4, 2),
      (po.id, '33333333-0000-0000-0000-000000000003', 45000, 30, 3),
      (po.id, '33333333-0000-0000-0000-000000000004', 70000, 6, 4);
    for i in 1..po.orders loop
      insert into public.orders (
        store_id, pre_order_id, customer_name, customer_wa, fulfillment, delivery_date,
        status, payment_status, paid_amount, shipping_fee, source, created_at
      ) values (
        store, po.id, names[1 + (i - 1) % 5], was[1 + (i - 1) % 5], 'pickup', kirim,
        'selesai', 'lunas', 0, 0, 'link', (kirim - 4)::timestamptz + make_interval(hours => 9 + i)
      ) returning id into order_id;
      -- Setiap pesanan: satu menu utama (bergilir) dan, untuk pesanan genap, Risoles tambahan.
      -- Bolu pada pesanan ganjil memakai taburan keju.
      insert into public.order_items (order_id, po_item_id, product_name, price, qty, addons)
      select order_id, pi.id, p.name, pi.price, 1 + (i % 3),
             case when pi.sort = 4 and i % 2 = 1
                  then '[{"id": "66666666-0000-0000-0000-000000000001", "name": "Taburan keju", "price": 5000}]'::jsonb
                  else '[]'::jsonb end
        from public.po_items pi join public.products p on p.id = pi.product_id
       where pi.pre_order_id = po.id and pi.sort = 1 + ((i + po.months_ago) % 4);
      if i % 2 = 0 then
        insert into public.order_items (order_id, po_item_id, product_name, price, qty)
        select order_id, pi.id, p.name, pi.price, 2
          from public.po_items pi join public.products p on p.id = pi.product_id
         where pi.pre_order_id = po.id and pi.sort = 3;
      end if;
    end loop;
    -- Pelanggan rutin yang berhenti memesan: ikut PO September dan Oktober, tidak di November.
    if po.months_ago >= 2 and po.day < 20 then
      insert into public.orders (
        store_id, pre_order_id, customer_name, customer_wa, fulfillment, delivery_date,
        status, payment_status, paid_amount, shipping_fee, source, created_at
      ) values (
        store, po.id, 'Contoh Lusi', '6281500000006', 'pickup', kirim,
        'selesai', 'lunas', 0, 0, 'link', (kirim - 3)::timestamptz + interval '8 hours'
      ) returning id into order_id;
      insert into public.order_items (order_id, po_item_id, product_name, price, qty)
      select order_id, pi.id, p.name, pi.price, 1
        from public.po_items pi join public.products p on p.id = pi.product_id
       where pi.pre_order_id = po.id and pi.sort = 1;
    end if;
  end loop;
end $$;
