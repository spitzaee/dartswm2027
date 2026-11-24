-- =====================================================================
-- DartsWM2027 – Bilder-Speicher (Profilbilder & Spielerfotos)
-- Einmalig im Supabase "SQL Editor" ausführen (nach schema.sql).
-- =====================================================================

-- Zwei öffentliche Ordner ("Buckets"): Bilder sind per Link sichtbar,
-- hochladen/ändern darf aber nicht jeder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif']),
  ('players', 'players', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

-- Profilbilder: jeder nur in seinem eigenen Unterordner (<user-id>/…)
create policy "avatar upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar update own" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- Spielerfotos: nur Admins
create policy "player photos admin" on storage.objects for all to authenticated
  using (bucket_id = 'players' and public.is_admin())
  with check (bucket_id = 'players' and public.is_admin());
