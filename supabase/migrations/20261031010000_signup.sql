-- Pendaftaran mandiri lewat Google: toko draf otomatis dan onboarding yang bisa dilewati.

-- Toko draf belum punya nomor WhatsApp. `check` yang ada lolos untuk null.
alter table public.stores alter column wa_number drop not null;
-- Terisi saat owner menyelesaikan atau melewati onboarding, supaya tidak ditawari lagi.
alter table public.stores add column onboarded_at timestamptz;

-- Toko tanpa WhatsApp belum boleh dilihat pemesan; ownernya tetap melihat tokonya sendiri.
drop policy "stores public read" on public.stores;
create policy "stores public read" on public.stores
  for select using (wa_number is not null or owner_id = (select auth.uid()));

-- Akun yang sudah ada (dibuat manual) dianggap selesai onboarding.
update public.stores set onboarded_at = created_at;

-- Membuat toko draf untuk pengguna yang masuk bila belum punya. Idempoten: pemanggilan kedua
-- mengembalikan toko yang sama. Security definer karena tabel stores tidak punya policy insert;
-- pemiliknya selalu auth.uid(), tidak pernah argumen.
create function public.ensure_store(p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_name text := left(btrim(coalesce(p_name, '')), 80);
begin
  if v_uid is null then
    raise exception 'harus masuk dulu' using errcode = '28000';
  end if;
  -- Dua tab yang memanggil bersamaan tidak boleh membuat dua toko.
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text, 0));

  select id into v_id from public.stores where owner_id = v_uid order by created_at limit 1;
  if v_id is not null then
    return v_id;
  end if;

  if v_name = '' then
    v_name := 'Toko saya';
  end if;
  loop
    begin
      insert into public.stores (owner_id, name, slug)
      values (v_uid, v_name, 'toko-' || substr(md5(random()::text || clock_timestamp()::text), 1, 5))
      returning id into v_id;
      return v_id;
    exception when unique_violation then
      -- Slug acak bentrok: coba lagi dengan angka baru.
      null;
    end;
  end loop;
end;
$$;
revoke all on function public.ensure_store(text) from public, anon;
grant execute on function public.ensure_store(text) to authenticated;
