-- Tema default toko baru: "larisin", tampilan yang sama dengan dashboard owner.
-- Toko yang sudah ada tetap memakai tema yang tersimpan.
alter table public.stores alter column theme_key set default 'larisin';
