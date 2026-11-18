# Pengukuran corong pendaftaran

Tujuannya menjawab: dari kunjungan landing, berapa yang menekan daftar, berhasil login, dan akhirnya
membuka PO pertama.

## Yang dicatat

| Tahap | Sumber |
| --- | --- |
| Kunjungan landing | Vercel Web Analytics (`<Analytics />` di `src/app/page.tsx`) |
| Tekan tombol daftar | event server `signup_cta` di `/daftar`, dengan `dari` dan `inApp` |
| Pendaftaran baru | event server `signup_complete` dan baris `store_signups` |
| Onboarding selesai | `stores.onboarded_at` dan `stores.wa_number` |
| Produk, PO, pesanan pertama | `products`, `pre_orders`, `orders` |

Asal kunjungan (UTM, `fbclid`, `gclid`, `ttclid`, `msclkid`, referrer) disimpan di cookie `lp_asal`
oleh `FirstTouchCapture`, lalu dipindahkan ke `store_signups.source` oleh `/auth/callback`. Tabel ini
tertutup RLS karena `stores` bisa dibaca publik.

## Setup produksi

1. Aktifkan Web Analytics di proyek Vercel. Custom event butuh paket Vercel yang mendukungnya; tanpa
   itu `store_signups` tetap terisi.
2. `npx supabase db push` untuk migrasi `20261118000000_store_signups.sql`.

## Corong per sumber

```sql
select
  coalesce(s.source ->> 'utm_source', s.source ->> 'referrer', 'langsung') as sumber,
  count(*) as daftar,
  count(*) filter (where t.wa_number is not null) as ada_whatsapp,
  count(*) filter (
    where exists (select 1 from public.products p where p.store_id = t.id)
  ) as ada_produk,
  count(*) filter (
    where exists (select 1 from public.pre_orders po where po.store_id = t.id)
  ) as ada_po,
  count(*) filter (
    where exists (select 1 from public.orders o where o.store_id = t.id)
  ) as ada_pesanan
from public.store_signups s
join public.stores t on t.id = s.store_id
group by 1
order by daftar desc;
```
