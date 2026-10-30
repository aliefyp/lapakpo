-- Dashboard owner mendengar pesanan baru lewat Supabase Realtime (Postgres Changes). RLS
-- `orders owner all` tetap berlaku: tiap owner hanya menerima baris tokonya sendiri.
alter publication supabase_realtime add table public.orders;
